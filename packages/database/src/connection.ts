import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export function dataDirectory() {
  const cwd = process.cwd();
  return (
    process.env.QUILLA_DATA_DIR ||
    resolve(
      cwd.endsWith(join("apps", "web")) ? resolve(cwd, "../..") : cwd,
      ".data",
    )
  );
}
export class Database {
  readonly raw: DatabaseSync;
  constructor(path: string) {
    this.raw = new DatabaseSync(path);
    this.raw.exec(
      "PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;",
    );
  }
  one<T>(sql: string, ...values: SQLInputValue[]): T | undefined {
    return this.raw.prepare(sql).get(...values) as T | undefined;
  }
  all<T>(sql: string, ...values: SQLInputValue[]): T[] {
    return this.raw.prepare(sql).all(...values) as T[];
  }
  run(sql: string, ...values: SQLInputValue[]) {
    return this.raw.prepare(sql).run(...values);
  }
  transaction<T>(fn: () => T): T {
    this.raw.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      if (result instanceof Promise)
        throw new TypeError("Transactions must be synchronous.");
      this.raw.exec("COMMIT");
      return result;
    } catch (error) {
      if (this.raw.isTransaction) this.raw.exec("ROLLBACK");
      throw error;
    }
  }
  close() {
    this.raw.close();
  }
}
const shared = globalThis as typeof globalThis & { quillaDatabase?: Database };
export function getDatabase() {
  if (!shared.quillaDatabase) {
    const dir = dataDirectory();
    mkdirSync(dir, { recursive: true });
    shared.quillaDatabase = new Database(resolve(dir, "quilla.sqlite"));
  }
  return shared.quillaDatabase;
}
