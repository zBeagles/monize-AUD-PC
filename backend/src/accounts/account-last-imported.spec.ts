import { EntityManager } from "typeorm";
import { stampAccountsImported } from "./account-last-imported";

describe("stampAccountsImported", () => {
  const makeManager = () => {
    const query = jest.fn().mockResolvedValue([]);
    return { manager: { query } as unknown as EntityManager, query };
  };

  it("stamps each account once, scoped to the user", async () => {
    const { manager, query } = makeManager();

    await stampAccountsImported(manager, "user-1", ["a", "b", "a"]);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain("SET last_imported_at = CURRENT_TIMESTAMP");
    expect(sql).toContain("WHERE user_id = $1 AND id = ANY($2::uuid[])");
    expect(params).toEqual(["user-1", ["a", "b"]]);
  });

  it("writes nothing when there is no account to stamp", async () => {
    const { manager, query } = makeManager();

    await stampAccountsImported(manager, "user-1", []);

    expect(query).not.toHaveBeenCalled();
  });
});
