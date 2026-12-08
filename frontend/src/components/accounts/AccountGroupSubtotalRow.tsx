'use client';

import type { ConvertedTotal } from '@/lib/currency-total';
import { PartialTotal } from '@/components/ui/PartialTotal';
import { MoneyFigure } from '@/components/ui/MoneyFigure';
import { ACCOUNT_COLUMN_TIER } from './account-list-columns';

/** A group's converted total, in both layouts (partial when a rate is missing). */
export function GroupHeaderTotal({
  total,
  displayCurrency,
  provisionalCount,
}: {
  total: ConvertedTotal;
  displayCurrency: string;
  /** The estimates inside the group's balances, marked beside the total. */
  provisionalCount: number;
}) {
  return (
    <span
      className={`text-sm font-medium ${
        total.value >= 0
          ? 'text-gray-700 dark:text-gray-200'
          : 'text-red-600 dark:text-red-400'
      }`}
    >
      <PartialTotal total={total} displayCurrency={displayCurrency} provisionalCount={provisionalCount}>
        <MoneyFigure amount={total.value} currencyCode={displayCurrency} />
      </PartialTotal>
    </span>
  );
}

/**
 * The row closing an expanded group: its label and the group's converted
 * total under the Balance column. It shows the same total as the group's
 * header, which stays because a folded group shows only its header. Not
 * clickable: folding is the header's job.
 */
export function AccountGroupSubtotalRow({
  label,
  total,
  provisionalCount,
  displayCurrency,
  wrapped,
  cellPadding,
}: {
  label: string;
  total: ConvertedTotal;
  provisionalCount: number;
  displayCurrency: string;
  /** The phone's one-column card layout. */
  wrapped: boolean;
  cellPadding: string;
}) {
  const figure = (
    <GroupHeaderTotal total={total} displayCurrency={displayCurrency} provisionalCount={provisionalCount} />
  );
  const labelClass = 'text-sm font-semibold text-gray-700 dark:text-gray-200';
  return (
    <tr className="ui-ledger-subtotal bg-gray-50 dark:bg-gray-800/60 border-t-2 border-gray-300 dark:border-gray-600">
      {wrapped ? (
        <td className={cellPadding}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <span className={`${labelClass} truncate`}>{label}</span>
            <span className="text-right whitespace-nowrap">{figure}</span>
          </div>
        </td>
      ) : (
        <>
          <td className={`${cellPadding} ${labelClass}`}>{label}</td>
          <td className={ACCOUNT_COLUMN_TIER.type} aria-hidden="true" />
          <td className={ACCOUNT_COLUMN_TIER.status} aria-hidden="true" />
          <td className={ACCOUNT_COLUMN_TIER.lastReconciled} aria-hidden="true" />
          <td className={ACCOUNT_COLUMN_TIER.unreconciled} aria-hidden="true" />
          <td className={ACCOUNT_COLUMN_TIER.lastUpdated} aria-hidden="true" />
          <td className={`${cellPadding} text-right whitespace-nowrap`}>{figure}</td>
          <td
            className="hidden min-[480px]:table-cell sticky right-0 bg-gray-50 dark:bg-gray-800"
            aria-hidden="true"
          />
        </>
      )}
    </tr>
  );
}
