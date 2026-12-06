/**
 * Financial (tax) year arithmetic on `YYYY-MM-DD` strings. Mirrors
 * `backend/src/common/financial-year.util.ts`: a financial year opens on the
 * first day of the user's `financialYearStartMonth` and is named by the
 * calendar year it ends in, so with a July start FY2026 is 2025-07-01 to
 * 2026-06-30, and with a January start it is the calendar year.
 */

/** July, the Australian financial year; the column default. */
export const DEFAULT_FINANCIAL_YEAR_START_MONTH = 7;

/** A stored start month, or the default when it is missing or not 1-12. */
export function normalizeFinancialYearStartMonth(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12
    ? value
    : DEFAULT_FINANCIAL_YEAR_START_MONTH;
}

/** The financial year a `YYYY-MM-DD` date falls in. */
export function financialYearOf(ymd: string, startMonth: number): number {
  const month = normalizeFinancialYearStartMonth(startMonth);
  const y = Number(ymd.slice(0, 4));
  const m = Number(ymd.slice(5, 7));
  return month !== 1 && m >= month ? y + 1 : y;
}

/** True when the financial year is the calendar year (a January start). */
export function isCalendarFinancialYear(startMonth: number): boolean {
  return normalizeFinancialYearStartMonth(startMonth) === 1;
}
