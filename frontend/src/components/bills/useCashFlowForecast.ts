'use client';

import { useMemo } from 'react';
import { useFinancialToday } from '@/hooks/useFinancialToday';
import { chartSeriesColorAsidePrimary } from '@/lib/chart-colors';
import { buildAccountDropdownOptions } from '@/lib/account-utils';
import {
  buildForecast,
  buildMultiAccountForecast,
  getForecastSummary,
  ForecastPeriod,
  ForecastDataPoint,
  ForecastAccountSeries,
  FutureTransaction,
} from '@/lib/forecast';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { ScheduledTransaction } from '@/types/scheduled-transaction';
import { Account, AccountType } from '@/types/account';

/** One account line, as the chart and its tooltip need it. */
export interface CashFlowForecastAccountLine {
  accountId: string;
  name: string;
  color: string;
}

/**
 * A point on screen. `balances` is present only in multi-account mode, where
 * `balance` is the total of those per-account figures.
 */
export type CashFlowForecastPoint = ForecastDataPoint & { balances?: Record<string, number> };

/** No type filter; stable so it does not rebuild the options. */
const NO_ACCOUNT_TYPES: readonly AccountType[] = [];

/** Every forecast period, in the order the period switchers offer them. */
export const FORECAST_PERIODS: ForecastPeriod[] = ['week', 'month', '90days', '6months', 'year'];

/** Narrow a stored value to a forecast period, or `null` when it is not one. */
export function asForecastPeriod(value: unknown): ForecastPeriod | null {
  return FORECAST_PERIODS.includes(value as ForecastPeriod) ? (value as ForecastPeriod) : null;
}

/**
 * The accounts a forecast can be drawn for: open, and neither an asset nor a
 * brokerage account (neither moves on a scheduled cash flow). A non-empty
 * `accountTypes` keeps only accounts of those types.
 */
export function forecastAccountOptions(
  accounts: Account[],
  accountTypes: readonly AccountType[] = [],
): { value: string; label: string }[] {
  const typeFilter = accountTypes.length > 0 ? new Set<AccountType>(accountTypes) : null;
  return buildAccountDropdownOptions(
    accounts,
    a =>
      !a.isClosed &&
      a.accountType !== 'ASSET' &&
      a.accountSubType !== 'INVESTMENT_BROKERAGE' &&
      (typeFilter === null || typeFilter.has(a.accountType)),
    a => a.name,
    // The favourites/rest separator is a disabled row a `<select>` can render
    // and a checkbox list cannot, so drop it here rather than offering a
    // selectable rule.
  )
    .filter(option => !option.disabled)
    .map(option => ({ value: option.value, label: option.label }));
}

interface UseCashFlowForecastArgs {
  accounts: Account[];
  scheduledTransactions: ScheduledTransaction[];
  futureTransactions: FutureTransaction[];
  period: ForecastPeriod;
  /**
   * The selected account ids. Empty means every account on offer: one line when
   * no type filter is set, otherwise every account of the chosen types.
   */
  accountIds: string[];
  /**
   * Account types to forecast; empty means every type. With a type filter and
   * no account picked, the forecast is each matching account, not the "all
   * accounts" line: that line nets transfers as internal, which is only true
   * when every account is in it, so a transfer from an account left out would
   * vanish instead of arriving.
   */
  accountTypes?: readonly AccountType[];
}

export interface CashFlowForecast {
  accountOptions: { value: string; label: string }[];
  /** The selection in picker order, restricted to accounts still on offer. */
  orderedAccountIds: string[];
  isMultiAccount: boolean;
  /** A type filter is set and no open account has any of those types. */
  noMatchingAccounts: boolean;
  /** The currency every figure is in. */
  chartCurrency: string;
  points: CashFlowForecastPoint[];
  accountLines: CashFlowForecastAccountLine[];
  /** Currencies with no rate into `chartCurrency`; non-empty means no forecast. */
  missingCurrencies: string[];
  /** Ids of estimated schedules whose estimate is unknown; non-empty means no forecast. */
  unknownEstimates: string[];
  /** Ids of loan bills whose credit to the loan is unknown after the next occurrence; non-empty means no forecast. */
  unknownLoanCredits: string[];
  /** Ids of schedules with a line into an account in another currency; non-empty means no forecast. */
  crossCurrencyCredits: string[];
  summary: ReturnType<typeof getForecastSummary>;
  totalForecastedTransactions: number;
}

/**
 * The cash flow forecast for a period and an account selection. Shared by the
 * Bills & Deposits chart and the dashboard widget, so the two surfaces build
 * the same projection from the same inputs and cannot disagree about it.
 */
export function useCashFlowForecast({
  accounts,
  scheduledTransactions,
  futureTransactions,
  period,
  accountIds,
  accountTypes = NO_ACCOUNT_TYPES,
}: UseCashFlowForecastArgs): CashFlowForecast {
  const { convertToDefault, defaultCurrency } = useExchangeRates();
  const today = useFinancialToday();

  const accountOptions = useMemo(
    () => forecastAccountOptions(accounts, accountTypes),
    [accounts, accountTypes],
  );

  /**
   * The selection, in the picker's own order (favourites first, then
   * alphabetical) and restricted to accounts still on offer. That order is what
   * the legend reads and what colours are assigned from, so toggling a checkbox
   * cannot recolour the lines already drawn.
   */
  const orderedAccountIds = useMemo(() => {
    const selected = new Set(accountIds);
    return accountOptions.map(o => o.value).filter(id => selected.has(id));
  }, [accountOptions, accountIds]);

  // The accounts drawn: the picked ones, else every account of the chosen
  // types, else (no type filter) none, which means the one all-accounts line.
  const typeFiltered = accountTypes.length > 0;
  const drawnAccountIds = useMemo(
    () =>
      orderedAccountIds.length > 0 || !typeFiltered
        ? orderedAccountIds
        : accountOptions.map(o => o.value),
    [orderedAccountIds, typeFiltered, accountOptions],
  );
  // A type filter that matches no account draws nothing, never every account.
  const noMatchingAccounts = typeFiltered && drawnAccountIds.length === 0;

  const isMultiAccount = drawnAccountIds.length > 1;

  // Determine display currency from selected accounts
  const { chartCurrency, needsConversion } = useMemo(() => {
    const selected = new Set(drawnAccountIds);
    const targetAccounts = selected.size === 0
      ? accounts.filter(a => !a.isClosed)
      : accounts.filter(a => selected.has(a.id));
    const currencies = new Set(targetAccounts.map(a => a.currencyCode));
    return {
      chartCurrency: currencies.size === 1 ? [...currencies][0] : defaultCurrency,
      needsConversion: currencies.size > 1,
    };
  }, [accounts, drawnAccountIds, defaultCurrency]);

  const forecast = useMemo<{
    points: CashFlowForecastPoint[];
    series: ForecastAccountSeries[];
    missingCurrencies: string[];
    unknownEstimates?: string[];
    unknownLoanCredits?: string[];
    crossCurrencyCredits?: string[];
  }>(() => {
    const convert = needsConversion ? convertToDefault : undefined;
    if (noMatchingAccounts) {
      return { points: [], series: [], missingCurrencies: [] };
    }
    if (isMultiAccount) {
      return buildMultiAccountForecast(
        accounts, scheduledTransactions, period, drawnAccountIds, futureTransactions,
        convert, today,
      );
    }
    // One account (or none, meaning all of them) is a single line, and that
    // line already is the total -- so it keeps the filled-area presentation
    // unchanged.
    const single = buildForecast(
      accounts, scheduledTransactions, period, drawnAccountIds[0] ?? 'all',
      futureTransactions, convert, today,
    );
    return {
      points: single.points as CashFlowForecastPoint[],
      series: [],
      missingCurrencies: single.missingCurrencies,
      unknownEstimates: single.unknownEstimates,
      unknownLoanCredits: single.unknownLoanCredits,
      crossCurrencyCredits: single.crossCurrencyCredits,
    };
  }, [accounts, scheduledTransactions, period, drawnAccountIds, noMatchingAccounts, isMultiAccount, futureTransactions, needsConversion, convertToDefault, today]);

  const accountLines: CashFlowForecastAccountLine[] = useMemo(
    () => forecast.series.map((s, i) => ({
      accountId: s.accountId,
      name: s.name,
      color: chartSeriesColorAsidePrimary(i),
    })),
    [forecast.series],
  );

  const summary = useMemo(
    () => getForecastSummary(forecast.points, chartCurrency),
    [forecast.points, chartCurrency],
  );

  const totalForecastedTransactions = useMemo(
    () => forecast.points.reduce((sum, dp) => sum + dp.transactions.length, 0),
    [forecast.points],
  );

  return {
    accountOptions,
    orderedAccountIds,
    isMultiAccount,
    noMatchingAccounts,
    chartCurrency,
    points: forecast.points,
    accountLines,
    missingCurrencies: forecast.missingCurrencies,
    unknownEstimates: forecast.unknownEstimates ?? [],
    unknownLoanCredits: forecast.unknownLoanCredits ?? [],
    crossCurrencyCredits: forecast.crossCurrencyCredits ?? [],
    summary,
    totalForecastedTransactions,
  };
}
