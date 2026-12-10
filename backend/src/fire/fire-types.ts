/**
 * The FIRE projection's inputs and outputs (docs/specs/fire-projection.md).
 * Every figure is in today's dollars; every rate is a fraction (0.08 = 8%).
 * Nothing here is fetched: the owner supplies every assumption.
 */

export const FIRE_ADJUSTMENT_KINDS = [
  "EXPENSE",
  "SALARY",
  "OTHER_INCOME",
] as const;
export type FireAdjustmentKind = (typeof FIRE_ADJUSTMENT_KINDS)[number];

export interface FirePersonInputs {
  name: string;
  /** yyyy-MM-dd; decides the age each year and the preservation age. */
  birthDate: string;
  /** Overrides the preservation age the birth date gives; null uses the table. */
  preservationAgeOverride: number | null;
  /** Investments outside super, excluding the equity in the home. */
  nonSuperBalance: number;
  superBalance: number;
  /** Gross salary before salary sacrifice, excluding employer super. */
  salary: number;
  /** Pre-tax income that continues after FIRE: a pension, net rent. */
  otherIncome: number;
  employerSuperRate: number;
  /** Extra concessional (salary sacrifice), as a fraction of salary. */
  salarySacrificeRate: number;
  /** After-tax (non-concessional) contributions, as a fraction of salary. */
  nonConcessionalRate: number;
}

export interface FireMortgageInputs {
  balance: number;
  interestRate: number;
  yearsRemaining: number;
  extraAnnualRepayment: number;
}

/** A change added to a base figure for each year from `fromYear` to `toYear`. */
export interface FireAdjustment {
  label: string;
  kind: FireAdjustmentKind;
  /** Which person a SALARY or OTHER_INCOME change belongs to (0 or 1). */
  person: number;
  fromYear: number;
  /** Inclusive; null means every year from `fromYear` on. */
  toYear: number | null;
  /** Added each year; negative lowers the base figure. */
  amount: number;
}

/** `rate` applies to each dollar of taxable income above `threshold`. */
export interface FireTaxBracket {
  threshold: number;
  rate: number;
}

/** How the non-super portfolio's return arrives, as fractions summing to 1. */
export interface FireReturnMix {
  frankedDividends: number;
  unfrankedIncome: number;
  discountedGains: number;
  undiscountedGains: number;
  unrealisedGains: number;
}

export interface FireInputs {
  people: FirePersonInputs[];
  /** Household spending, excluding mortgage repayments. */
  annualExpenses: number;
  inflationRate: number;
  /** Nominal growth while working. */
  growthRateAccumulation: number;
  /** Nominal growth from FIRE until super can be reached. */
  growthRateBridge: number;
  /** Nominal growth once super can be reached. */
  growthRateRetirement: number;
  /** Age of the oldest person by which super alone must have lasted. */
  superMustLastToAge: number;
  mortgage: FireMortgageInputs | null;
  adjustments: FireAdjustment[];
  taxBrackets: FireTaxBracket[];
  medicareLevyRate: number;
  concessionalCap: number;
  contributionsTaxRate: number;
  superEarningsTaxRate: number;
  /** The company tax rate a franking credit carries. */
  frankingCreditRate: number;
  /** Share of a withdrawal from non-super investments that is a capital gain. */
  withdrawalGainShare: number;
  returnMix: FireReturnMix;
  /** Share of each year's surplus invested in the first person's name. */
  firstPersonInvestmentShare: number;
}

export type FirePhase = "WORKING" | "BRIDGING" | "SUPER_ACCESSIBLE";

export interface FireYearRow {
  year: number;
  /** Each person's age in the year (year minus birth year). */
  ages: number[];
  phase: FirePhase;
  expenses: number;
  mortgageRepayment: number;
  salary: number;
  otherIncome: number;
  /** Tax on salary and other income alone. */
  incomeTax: number;
  /** The extra tax the outside-super investment return adds on top of that income. */
  investmentTax: number;
  /** Outside-super investment earnings before tax. */
  investmentGrowth: number;
  /** Super earnings after the super earnings tax. */
  superGrowth: number;
  /**
   * Each dated change's amount in this year, in the order of
   * `inputs.adjustments`; null where the change does not apply.
   */
  adjustmentAmounts: (number | null)[];
  superContributions: number;
  superWithdrawals: number;
  nonSuperStart: number;
  nonSuperEnd: number;
  superStart: number;
  superEnd: number;
  /** Outside-super sum that must exist now to fund the years until preservation. */
  bridgeRequired: number;
  /** Super sum needed at preservation to last to `superMustLastToAge`. */
  superRequired: number;
  /** Today's super grown to the preservation year at the bridge rate. */
  superAtPreservation: number;
  bridgeOk: boolean;
  superOk: boolean;
  combinedOk: boolean;
  /** Spending no balance could fund this year; 0 when fully funded. */
  shortfall: number;
}

export interface FireSummary {
  startYear: number;
  horizonEndYear: number;
  /** null when FIRE is not reached by the horizon. */
  fireYear: number | null;
  yearsToFire: number | null;
  ageAtFire: number | null;
  preservationAge: number;
  preservationYear: number;
  /** The year the oldest person reaches `superMustLastToAge`. */
  superMustLastYear: number;
  /** Outside-super balance at the start of the preservation year. */
  nonSuperAtPreservation: number | null;
  /** First year after FIRE that spending could not be funded; null if never. */
  fundsRunOutYear: number | null;
  fundsRunOutAge: number | null;
  /**
   * True when, in the FIRE year, outside investments covered the bridge but
   * super alone fell short: more super contributions would help. null when
   * FIRE is not reached.
   */
  additionalSuperHelps: boolean | null;
  realRates: {
    accumulation: number;
    bridge: number;
    retirement: number;
  };
}

export interface FireProjection {
  summary: FireSummary;
  years: FireYearRow[];
}
