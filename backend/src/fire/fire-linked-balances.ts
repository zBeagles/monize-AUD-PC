import { BadRequestException } from "@nestjs/common";
import { tr } from "../i18n/translate";
import { roundMoney, sumMoney } from "../common/round.util";
import type {
  AccountsService,
  LlmAccountRow,
} from "../accounts/accounts.service";
import { FireInputs, FireLinkedBalance } from "./fire-types";

export interface ResolvedFireInputs {
  /** The inputs with each person's balances raised by their picked accounts. */
  inputs: FireInputs;
  linkedBalances: FireLinkedBalance[];
  currency: string;
}

/**
 * Adds the current value of each person's picked Monize accounts to the
 * amounts they typed (docs/specs/fire-projection.md, "Starting balances").
 * Every account is read through `getLlmAccounts`, the per-account value the
 * Accounts list shows (a brokerage at market value), converted into the
 * reporting currency. An account that cannot be valued refuses the
 * projection with its name and the repair, never a guess or a zero.
 */
export async function resolveLinkedBalances(
  accounts: Pick<AccountsService, "getLlmAccounts">,
  reportingCurrency: () => Promise<string>,
  userId: string,
  inputs: FireInputs,
): Promise<ResolvedFireInputs> {
  const picked = inputs.people.map((p) => ({
    nonSuper: p.nonSuperAccountIds ?? [],
    super: p.superAccountIds ?? [],
  }));
  const all = picked.flatMap((p) => [...p.nonSuper, ...p.super]);
  if (new Set(all).size !== all.length) {
    throw new BadRequestException(
      tr(
        "errors.fire.accountPickedTwice",
        "An account can count only once: pick it for one person and one balance",
      ),
    );
  }

  // Nothing picked: the typed amounts are the whole balance, and reading
  // every account just to ignore it would slow each keystroke's projection.
  if (all.length === 0) {
    return {
      inputs,
      linkedBalances: inputs.people.map(() => ({ nonSuper: 0, super: 0 })),
      currency: await reportingCurrency(),
    };
  }

  const answer = await accounts.getLlmAccounts(userId, {
    accountIds: all,
    status: "all",
  });
  const byId = new Map(answer.accounts.map((a) => [a.id, a]));
  const currency = answer.defaultCurrency;

  const valueOf = (id: string): number => {
    const row = byId.get(id);
    if (!row) {
      throw new BadRequestException(
        tr(
          "errors.fire.accountNotFound",
          "An account picked for the FIRE planner no longer exists. Remove it from the scenario.",
        ),
      );
    }
    return valueInReportingCurrency(row, currency);
  };

  const linkedBalances = picked.map((p) => ({
    nonSuper: sumMoney(p.nonSuper.map(valueOf)),
    super: sumMoney(p.super.map(valueOf)),
  }));

  return {
    inputs: {
      ...inputs,
      people: inputs.people.map((person, i) => ({
        ...person,
        nonSuperBalance: roundMoney(
          person.nonSuperBalance + linkedBalances[i].nonSuper,
        ),
        superBalance: roundMoney(person.superBalance + linkedBalances[i].super),
      })),
    },
    linkedBalances,
    currency,
  };
}

function valueInReportingCurrency(
  row: LlmAccountRow,
  currency: string,
): number {
  if (row.balanceInDefaultCurrency !== null) {
    return row.balanceInDefaultCurrency;
  }
  if (!row.valuationComplete) {
    throw new BadRequestException(
      tr(
        "errors.fire.accountUnpriced",
        `${row.name} holds a security with no current price. Update its price on the Securities page, or remove the account from the scenario.`,
        { name: row.name },
      ),
    );
  }
  throw new BadRequestException(
    tr(
      "errors.fire.accountNoRate",
      `${row.name} is in ${row.currency} and there is no exchange rate to ${currency}. Add one on the Currencies page, or remove the account from the scenario.`,
      { name: row.name, from: row.currency, to: currency },
    ),
  );
}
