import { expect, it } from "vitest";
import { Database, migrate } from "@quilla/database";

it("adds revisions to existing draft rows without rewriting their content and is repeatable", () => {
  const db = new Database(":memory:");
  try {
    db.raw
      .exec(`CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      INSERT INTO schema_migrations VALUES(1,'2026-01-01'),(2,'2026-01-02');
      CREATE TABLE requests(id TEXT PRIMARY KEY, workspace_id TEXT, customer_id TEXT);
      CREATE TABLE payments(id TEXT PRIMARY KEY, event_key TEXT NOT NULL UNIQUE, workspace_id TEXT, agreement_id TEXT, amount_minor INTEGER, currency TEXT, status TEXT, provider TEXT, created_at TEXT);
      CREATE TABLE template_drafts(id TEXT PRIMARY KEY, definition TEXT NOT NULL, notes TEXT NOT NULL);
      INSERT INTO template_drafts VALUES('existing','{"name":"Conservar"}','Notas originales');`);
    migrate(db);
    migrate(db);
    expect(
      db.one("SELECT * FROM template_drafts WHERE id='existing'"),
    ).toMatchObject({
      id: "existing",
      definition: '{"name":"Conservar"}',
      notes: "Notas originales",
      revision: 1,
    });
    expect(db.all("SELECT version FROM schema_migrations")).toHaveLength(7);
  } finally {
    db.close();
  }
});
