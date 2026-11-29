import type { Database } from "./connection";
export function migrate(db: Database) {
  db.raw.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
  `);
  if (!db.one("SELECT version FROM schema_migrations WHERE version=1"))
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=1"))
        return;
      db.raw.exec(`
      CREATE TABLE workspaces (id TEXT PRIMARY KEY, brand TEXT NOT NULL CHECK(json_valid(brand)));
      CREATE TABLE customers (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), user_id TEXT, name TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, UNIQUE(workspace_id,user_id), UNIQUE(workspace_id,id));
      CREATE TABLE members (workspace_id TEXT NOT NULL REFERENCES workspaces(id), user_id TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('owner','staff','customer')), customer_id TEXT REFERENCES customers(id), PRIMARY KEY(workspace_id,user_id), FOREIGN KEY(workspace_id,customer_id) REFERENCES customers(workspace_id,id));
      CREATE TABLE product_versions (workspace_id TEXT NOT NULL REFERENCES workspaces(id), product_id TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0), definition TEXT NOT NULL CHECK(json_valid(definition)), published_at TEXT NOT NULL, PRIMARY KEY(workspace_id,product_id,version));
      CREATE TABLE requests (id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), customer_id TEXT NOT NULL REFERENCES customers(id), product_id TEXT NOT NULL, product_version INTEGER NOT NULL, answers TEXT NOT NULL CHECK(json_valid(answers)), status TEXT NOT NULL CHECK(status IN ('submitted','quoted','closed')), created_at TEXT NOT NULL, UNIQUE(workspace_id,id), FOREIGN KEY(workspace_id,customer_id) REFERENCES customers(workspace_id,id), FOREIGN KEY(workspace_id,product_id,product_version) REFERENCES product_versions(workspace_id,product_id,version));
      CREATE TABLE offers (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), request_id TEXT NOT NULL UNIQUE REFERENCES requests(id), amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), currency TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('sent','accepted','expired')), expires_at TEXT NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), brand_snapshot TEXT NOT NULL CHECK(json_valid(brand_snapshot)), answers TEXT NOT NULL CHECK(json_valid(answers)), created_at TEXT NOT NULL, UNIQUE(workspace_id,id), FOREIGN KEY(workspace_id,request_id) REFERENCES requests(workspace_id,id));
      CREATE TABLE agreements (id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), request_id TEXT NOT NULL REFERENCES requests(id), offer_id TEXT NOT NULL UNIQUE REFERENCES offers(id), customer_id TEXT NOT NULL REFERENCES customers(id), status TEXT NOT NULL CHECK(status IN ('pending','active','ended','cancelled')), starts_on TEXT NOT NULL, ends_on TEXT NOT NULL, activated_at TEXT, created_at TEXT NOT NULL, UNIQUE(workspace_id,id), FOREIGN KEY(workspace_id,request_id) REFERENCES requests(workspace_id,id), FOREIGN KEY(workspace_id,offer_id) REFERENCES offers(workspace_id,id), FOREIGN KEY(workspace_id,customer_id) REFERENCES customers(workspace_id,id));
      CREATE TABLE payments (id TEXT PRIMARY KEY, event_key TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), agreement_id TEXT NOT NULL UNIQUE REFERENCES agreements(id), amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), currency TEXT NOT NULL, status TEXT NOT NULL CHECK(status='succeeded'), provider TEXT NOT NULL CHECK(provider='demo'), created_at TEXT NOT NULL, FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id));
      CREATE TABLE cases (id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), agreement_id TEXT NOT NULL REFERENCES agreements(id), customer_id TEXT NOT NULL REFERENCES customers(id), title TEXT NOT NULL, description TEXT NOT NULL, incident_date TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('open','in_review','waiting','resolved')), priority TEXT NOT NULL CHECK(priority IN ('normal','urgent')), created_at TEXT NOT NULL, UNIQUE(workspace_id,id), FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id), FOREIGN KEY(workspace_id,customer_id) REFERENCES customers(workspace_id,id));
      CREATE TABLE messages (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), case_id TEXT NOT NULL REFERENCES cases(id), body TEXT NOT NULL, visibility TEXT NOT NULL CHECK(visibility IN ('shared','internal')), author_name TEXT NOT NULL, author_role TEXT NOT NULL CHECK(author_role IN ('owner','staff','customer')), created_at TEXT NOT NULL, FOREIGN KEY(workspace_id,case_id) REFERENCES cases(workspace_id,id));
      CREATE TABLE documents (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), case_id TEXT NOT NULL REFERENCES cases(id), name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL CHECK(size>0 AND size<=5242880), content BLOB NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(workspace_id,case_id) REFERENCES cases(workspace_id,id));
      CREATE TABLE audit_events (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), resource_id TEXT NOT NULL, action TEXT NOT NULL, actor_name TEXT NOT NULL, actor_id TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE template_drafts (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), product_id TEXT NOT NULL, definition TEXT NOT NULL CHECK(json_valid(definition)), notes TEXT NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL, published_at TEXT);
      CREATE TRIGGER immutable_products_update BEFORE UPDATE ON product_versions BEGIN SELECT RAISE(ABORT,'Published products are immutable'); END;
      CREATE TRIGGER immutable_products_delete BEFORE DELETE ON product_versions BEGIN SELECT RAISE(ABORT,'Published products are immutable'); END;
      CREATE TRIGGER immutable_payments_update BEFORE UPDATE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
      CREATE TRIGGER immutable_payments_delete BEFORE DELETE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
      CREATE TRIGGER immutable_offer_snapshot BEFORE UPDATE ON offers WHEN OLD.amount_minor IS NOT NEW.amount_minor OR OLD.snapshot IS NOT NEW.snapshot OR OLD.answers IS NOT NEW.answers OR OLD.brand_snapshot IS NOT NEW.brand_snapshot OR OLD.currency IS NOT NEW.currency OR OLD.request_id IS NOT NEW.request_id OR OLD.workspace_id IS NOT NEW.workspace_id OR OLD.expires_at IS NOT NEW.expires_at OR OLD.created_at IS NOT NEW.created_at OR OLD.status<>'sent' BEGIN SELECT RAISE(ABORT,'Offer snapshots are immutable'); END;
      CREATE TRIGGER offers_no_delete BEFORE DELETE ON offers BEGIN SELECT RAISE(ABORT,'Offers are append-only'); END;
      CREATE TRIGGER immutable_request_content BEFORE UPDATE OF workspace_id,customer_id,product_id,product_version,answers ON requests BEGIN SELECT RAISE(ABORT,'Request content is immutable'); END;
      CREATE TRIGGER immutable_agreement_terms BEFORE UPDATE OF workspace_id,request_id,offer_id,customer_id,starts_on,ends_on ON agreements BEGIN SELECT RAISE(ABORT,'Agreement terms are immutable'); END;
      CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_events BEGIN SELECT RAISE(ABORT,'Audit is append-only'); END;
      CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_events BEGIN SELECT RAISE(ABORT,'Audit is append-only'); END;
      CREATE TABLE outbox (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE INDEX request_customer ON requests(workspace_id,customer_id,created_at);
      CREATE INDEX agreement_customer ON agreements(workspace_id,customer_id,created_at);
      CREATE INDEX case_customer ON cases(workspace_id,customer_id,created_at);
      CREATE INDEX message_case ON messages(workspace_id,case_id,created_at);
      CREATE INDEX audit_resource ON audit_events(workspace_id,resource_id,created_at);
    `);
      db.run(
        "INSERT INTO schema_migrations VALUES(1,?)",
        new Date().toISOString(),
      );
    });
  migrateConversations(db);
  if (!db.one("SELECT version FROM schema_migrations WHERE version=3"))
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=3"))
        return;
      db.raw.exec(
        "ALTER TABLE template_drafts ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0)",
      );
      db.run(
        "INSERT INTO schema_migrations VALUES(3,?)",
        new Date().toISOString(),
      );
    });
  if (!db.one("SELECT version FROM schema_migrations WHERE version=4"))
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=4"))
        return;
      db.raw.exec(
        "ALTER TABLE requests ADD COLUMN submission_id TEXT; CREATE UNIQUE INDEX request_submission ON requests(workspace_id,customer_id,submission_id)",
      );
      db.run(
        "INSERT INTO schema_migrations VALUES(4,?)",
        new Date().toISOString(),
      );
    });
  migratePaymentProviders(db);
  // Version 6 (5 is left free for the payments migration on its own branch).
  // Notices gain a sent marker and the last delivery error. Existing rows stay
  // pending, so the first dispatch delivers what was only prepared before.
  if (!db.one("SELECT version FROM schema_migrations WHERE version=6"))
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=6"))
        return;
      const columns = db
        .all<{ name: string }>("PRAGMA table_info(outbox)")
        .map((column) => column.name);
      if (columns.length && !columns.includes("sent_at"))
        db.raw.exec("ALTER TABLE outbox ADD COLUMN sent_at TEXT");
      if (columns.length && !columns.includes("last_error"))
        db.raw.exec("ALTER TABLE outbox ADD COLUMN last_error TEXT");
      db.run(
        "INSERT INTO schema_migrations VALUES(6,?)",
        new Date().toISOString(),
      );
    });
  // Version 7: one invoice per paid agreement, prepared in the payment's
  // transaction and issued afterwards. Its content never changes, and once
  // issued the row is final: correcting it is a corrective invoice, not an edit.
  if (!db.one("SELECT version FROM schema_migrations WHERE version=7"))
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=7"))
        return;
      db.raw.exec(`
        CREATE TABLE invoices (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), agreement_id TEXT NOT NULL UNIQUE REFERENCES agreements(id), environment TEXT NOT NULL CHECK(environment IN ('test','live')), description TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), currency TEXT NOT NULL, created_at TEXT NOT NULL, provider_id TEXT, number TEXT, issued_at TEXT, last_error TEXT, CHECK((issued_at IS NULL)=(number IS NULL) AND (number IS NULL)=(provider_id IS NULL)), FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id));
        CREATE TRIGGER immutable_invoice_content BEFORE UPDATE OF id,workspace_id,agreement_id,environment,description,amount_minor,currency,created_at ON invoices BEGIN SELECT RAISE(ABORT,'Invoice content is immutable'); END;
        CREATE TRIGGER issued_invoice_final BEFORE UPDATE ON invoices WHEN OLD.issued_at IS NOT NULL BEGIN SELECT RAISE(ABORT,'Issued invoices are final'); END;
        CREATE TRIGGER invoices_no_delete BEFORE DELETE ON invoices BEGIN SELECT RAISE(ABORT,'Invoices are append-only'); END;
      `);
      db.run(
        "INSERT INTO schema_migrations VALUES(7,?)",
        new Date().toISOString(),
      );
    });
}

/** Migration 5 lets a payment come from Stripe as well as from the simulation.
 * SQLite cannot alter a CHECK constraint, so `payments` is rebuilt with the same
 * columns plus the nullable Stripe Checkout session id. Existing rows are copied
 * unchanged and the append-only triggers are recreated under their old names. */
function migratePaymentProviders(db: Database) {
  if (db.one("SELECT version FROM schema_migrations WHERE version=5")) return;
  db.raw.exec("PRAGMA foreign_keys=OFF");
  try {
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=5"))
        return;
      db.raw.exec(`
        CREATE TABLE payments_next (id TEXT PRIMARY KEY, event_key TEXT NOT NULL UNIQUE, workspace_id TEXT NOT NULL REFERENCES workspaces(id), agreement_id TEXT NOT NULL UNIQUE REFERENCES agreements(id), amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), currency TEXT NOT NULL, status TEXT NOT NULL CHECK(status='succeeded'), provider TEXT NOT NULL CHECK(provider IN ('demo','stripe')), created_at TEXT NOT NULL, checkout_session_id TEXT, FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id));
        INSERT INTO payments_next(id,event_key,workspace_id,agreement_id,amount_minor,currency,status,provider,created_at)
          SELECT id,event_key,workspace_id,agreement_id,amount_minor,currency,status,provider,created_at FROM payments;
        DROP TABLE payments;
        ALTER TABLE payments_next RENAME TO payments;
        CREATE TRIGGER immutable_payments_update BEFORE UPDATE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
        CREATE TRIGGER immutable_payments_delete BEFORE DELETE ON payments BEGIN SELECT RAISE(ABORT,'Payments are append-only'); END;
      `);
      if (db.all("PRAGMA foreign_key_check").length)
        throw new Error("Payment migration violates a foreign key");
      db.run(
        "INSERT INTO schema_migrations VALUES(5,?)",
        new Date().toISOString(),
      );
    });
  } finally {
    db.raw.exec("PRAGMA foreign_keys=ON");
  }
}

/** Rebuild the parent table with foreign keys disabled outside the transaction.
 * Existing children keep their `cases` reference; all rows are checked before commit. */
function migrateConversations(db: Database) {
  if (db.one("SELECT version FROM schema_migrations WHERE version=2")) return;
  db.raw.exec("PRAGMA foreign_keys=OFF");
  try {
    db.transaction(() => {
      if (db.one("SELECT version FROM schema_migrations WHERE version=2"))
        return;
      db.raw.exec(`
        CREATE TABLE cases_next (
          id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
          workspace_id TEXT NOT NULL REFERENCES workspaces(id),
          agreement_id TEXT, customer_id TEXT NOT NULL,
          title TEXT NOT NULL, description TEXT NOT NULL, incident_date TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('open','in_review','waiting','approved','rejected','resolved')),
          priority TEXT NOT NULL CHECK(priority IN ('low','normal','high','urgent')),
          created_at TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'claim' CHECK(kind IN ('claim','question')),
          incident_location TEXT NOT NULL DEFAULT '', incident_type TEXT NOT NULL DEFAULT '',
          assigned_to TEXT, estimated_minor INTEGER CHECK(estimated_minor>=0 AND estimated_minor<=100000000),
          approved_minor INTEGER CHECK(approved_minor>=0 AND approved_minor<=100000000),
          UNIQUE(workspace_id,id),
          FOREIGN KEY(workspace_id,agreement_id) REFERENCES agreements(workspace_id,id),
          FOREIGN KEY(workspace_id,customer_id) REFERENCES customers(workspace_id,id),
          FOREIGN KEY(workspace_id,assigned_to) REFERENCES members(workspace_id,user_id)
        );
        INSERT INTO cases_next(id,reference,workspace_id,agreement_id,customer_id,title,description,incident_date,status,priority,created_at)
          SELECT id,reference,workspace_id,agreement_id,customer_id,title,description,incident_date,status,priority,created_at FROM cases;
        DROP TABLE cases;
        ALTER TABLE cases_next RENAME TO cases;
        CREATE INDEX case_customer ON cases(workspace_id,customer_id,created_at);
        ALTER TABLE messages ADD COLUMN author_id TEXT NOT NULL DEFAULT '';
        CREATE TABLE conversation_reads (
          workspace_id TEXT NOT NULL, case_id TEXT NOT NULL, user_id TEXT NOT NULL,
          last_sequence INTEGER NOT NULL CHECK(last_sequence>=0),
          PRIMARY KEY(workspace_id,case_id,user_id),
          FOREIGN KEY(workspace_id,case_id) REFERENCES cases(workspace_id,id),
          FOREIGN KEY(workspace_id,user_id) REFERENCES members(workspace_id,user_id)
        );
      `);
      if (db.all("PRAGMA foreign_key_check").length)
        throw new Error("Conversation migration violates a foreign key");
      db.run(
        "INSERT INTO schema_migrations VALUES(2,?)",
        new Date().toISOString(),
      );
    });
  } finally {
    db.raw.exec("PRAGMA foreign_keys=ON");
  }
}
