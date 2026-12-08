import { EntityManager } from "typeorm";

/**
 * Record that these accounts' transactions were just brought in from outside
 * (a file import or a bank-sync download), for the Accounts list's "Last
 * Updated" column.
 *
 * Runs on the caller's transaction manager, so the stamp commits or rolls back
 * with the rows it describes: a failed import leaves the previous date. Scoped
 * by `user_id` as well as id, so a stray id from another user moves nothing.
 * `CURRENT_TIMESTAMP` is the transaction's start time, the same instant for
 * every account one import stamps.
 */
export async function stampAccountsImported(
  manager: EntityManager,
  userId: string,
  accountIds: Iterable<string>,
): Promise<void> {
  const ids = Array.from(new Set(accountIds));
  if (ids.length === 0) return;
  await manager.query(
    `UPDATE accounts
        SET last_imported_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND id = ANY($2::uuid[])`,
    [userId, ids],
  );
}
