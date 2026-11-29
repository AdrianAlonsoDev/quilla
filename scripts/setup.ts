import { mkdirSync, existsSync, unlinkSync } from "node:fs";
import { resolve, join } from "node:path";
import type { Actor } from "@quilla/domain";
import type { ExampleCustomer } from "./example-business";
const dir = process.env.QUILLA_DATA_DIR || resolve(".data");
process.env.QUILLA_DATA_DIR = dir;
mkdirSync(dir, { recursive: true });
if (process.argv.includes("--reset")) {
  for (const file of [
    "quilla.sqlite",
    "quilla.sqlite-wal",
    "quilla.sqlite-shm",
    "auth.sqlite",
    "auth.sqlite-wal",
    "auth.sqlite-shm",
  ]) {
    const path = join(dir, file);
    if (existsSync(path)) unlinkSync(path);
  }
}
const { getDatabase, migrate, Repository, installationId, Database } =
  await import("@quilla/database");
// Migrate before initializing authentication: a clean installation has no auth tables yet.
const { migrateAuthDatabase } = await import("@quilla/auth/factory");
const migrationDatabase = new Database(join(dir, "auth.sqlite"));
try {
  await migrateAuthDatabase({
    database: migrationDatabase,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3210",
    secret: crypto.randomUUID() + crypto.randomUUID(),
  });
} finally {
  migrationDatabase.close();
}
const { auth, authDatabase } = await import("@quilla/auth");
const {
  exampleCustomers,
  exampleJoinedAt,
  exampleTeam,
  hasSignIn,
  isNewInstallation,
  openExampleBusiness,
  seedExampleBusiness,
} = await import("./example-business");
const db = getDatabase();
migrate(db);
const repo = new Repository(db);
const now = new Date();
const password = "SetSail2026!";
const account = async (person: { name: string; email: string }) =>
  authDatabase.one<{ id: string; name: string; email: string }>(
    'SELECT id,name,email FROM "user" WHERE email=?',
    person.email,
  ) ??
  (
    await auth.api.signUpEmail({
      body: { name: person.name, email: person.email, password },
    })
  ).user;
// Only an installation whose workspace does not exist yet receives the example.
// An existing one keeps its brand, catalogue, accounts and history untouched.
if (isNewInstallation(repo, installationId)) {
  // Sign-ins first: they live in the other database and are safe to repeat.
  const keys = Object.keys(exampleCustomers) as ExampleCustomer[];
  const owner = await account(exampleTeam);
  const users = new Map<ExampleCustomer, Awaited<ReturnType<typeof account>>>();
  // Customers of the past weeks are records only: they get no sign-in.
  for (const key of keys)
    users.set(
      key,
      hasSignIn(key)
        ? await account(exampleCustomers[key])
        : {
            id: `example-${key}`,
            name: exampleCustomers[key].name,
            email: exampleCustomers[key].email,
          },
    );
  // From here on nothing waits: the business is created in one go.
  openExampleBusiness(repo, installationId, now);
  repo.actor(owner, installationId, exampleJoinedAt(exampleTeam, now));
  repo.setRole(installationId, owner.id, "owner");
  const customers = {} as Record<ExampleCustomer, Actor>;
  for (const key of keys)
    customers[key] = repo.actor(
      users.get(key)!,
      installationId,
      exampleJoinedAt(exampleCustomers[key], now),
    );
  seedExampleBusiness({ repo, team: repo.actor(owner), customers, now });
  console.log(
    "\nQuilla is ready: an example maritime insurance business. All records are fictional; payments are simulated.\n",
  );
  console.log(
    `Team: ${exampleTeam.email} · Customer: ${exampleCustomers.mira.email}\nPassword: ${password}\nRun: pnpm dev → http://localhost:3210\n`,
  );
} else
  console.log(
    "\nQuilla is ready. This installation already existed, so its brand, catalogue, accounts and records were left as they are.\nTo start again with the example business, stop the server and run pnpm db:reset (it deletes the local databases).\nRun: pnpm dev → http://localhost:3210\n",
  );
process.exit(0);
