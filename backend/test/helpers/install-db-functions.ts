import * as fs from "fs";
import * as path from "path";
import { DataSource } from "typeorm";
import { REQUIRED_DB_FUNCTIONS } from "@/common/db/required-db-functions";

const MIGRATIONS_DIR = path.join(__dirname, "../../../database/migrations");

/**
 * Install one of the SQL functions the entities cannot create.
 *
 * `synchronize` builds tables, never functions, and a function created by an
 * earlier spec survives `dropSchema`. A spec that calls one therefore passed
 * only when a spec before it, in the same shard's database, had installed it,
 * which the duration-balanced shard split showed (mny-import.integration.spec.ts
 * ran first on a fresh database). Name the function here instead: its
 * migration, as listed in `REQUIRED_DB_FUNCTIONS`, is a `CREATE OR REPLACE`
 * and re-applies as a no-op.
 */
export async function installDbFunction(
  dataSource: DataSource,
  name: string,
): Promise<void> {
  const entry = REQUIRED_DB_FUNCTIONS.find((fn) => fn.name === name);
  if (!entry) throw new Error(`${name} is not in REQUIRED_DB_FUNCTIONS`);
  await dataSource.query(
    fs.readFileSync(path.join(MIGRATIONS_DIR, entry.migration), "utf8"),
  );
}
