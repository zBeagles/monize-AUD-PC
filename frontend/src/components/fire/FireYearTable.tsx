'use client';

import { Fragment, useState } from 'react';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { HOVER_ROW_ON_CARD } from '@/components/ui/Card';
import { INTERACTIVE_ROW_FOCUS_CLASS, activateOnKey } from '@/components/ui/interactive-row';
import { TABLE_BODY_CLASS, TABLE_CLASS, Td, Th } from '@/components/ui/Table';
import { useRowPress } from '@/hooks/useRowPress';
import { FireYearDetail } from './FireYearDetail';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { sumMoney } from '@/lib/format';
import type { FireAdjustment, FireProjection, FireYearRow } from '@/types/fire';

interface FireYearTableProps {
  projection: FireProjection;
  /** The dated changes the projection was computed with, for their sub-columns. */
  adjustments: FireAdjustment[];
}

/** The table's columns, which an open year's detail row spans. */
/** Columns in a year's row, not counting the changes column. */
const BASE_COLUMN_COUNT = 15;

/**
 * The workings, one row per year, folded away until asked for. A year opens
 * into its full detail directly beneath it and closes again on a second click.
 */
export function FireYearTable({ projection, adjustments }: FireYearTableProps) {
  const t = useTranslations('fire.table');
  const { formatCurrency } = useNumberFormat();
  const [open, setOpen] = useState(false);
  // Several years can be open at once; each closes on its own.
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const toggle = (r: FireYearRow) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(r.year)) next.delete(r.year);
      else next.add(r.year);
      return next;
    });
  const { getRowHandlers } = useRowPress({ onClick: toggle, onOpenActions: toggle });
  const money = (v: number) => formatCurrency(v);
  // The changes column only appears once there is a change to total.
  const hasChanges = adjustments.length > 0;
  const columnCount = BASE_COLUMN_COUNT + (hasChanges ? 1 : 0);
  // The year's changes over time as one net figure: extra salary or income
  // adds, extra spending subtracts. Blank when no change applies that year.
  const changesTotal = (r: FireYearRow): string => {
    const applying = r.adjustmentAmounts.flatMap((amount, i) =>
      amount === null ? [] : [adjustments[i]?.kind === 'EXPENSE' ? -amount : amount],
    );
    return applying.length === 0 ? '' : money(sumMoney(applying));
  };

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
        <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? t('hide') : t('show')}
        </Button>
      </div>
      {open && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('selectHelp')}</p>}
      {open && (
        <div className="mt-4 overflow-x-auto">
          <table className={TABLE_CLASS}>
            <thead>
              <tr>
                <Th>{t('columns.year')}</Th>
                <Th>{t('columns.age')}</Th>
                <Th>{t('columns.phase')}</Th>
                <Th align="right">{t('columns.salary')}</Th>
                <Th align="right">{t('columns.otherIncome')}</Th>
                <Th align="right">{t('columns.incomeTax')}</Th>
                <Th align="right">{t('columns.investmentGrowth')}</Th>
                <Th align="right">{t('columns.investmentTax')}</Th>
                <Th align="right">{t('columns.superGrowth')}</Th>
                <Th align="right">{t('columns.spending')}</Th>
                {hasChanges && <Th align="right">{t('columns.changes')}</Th>}
                <Th align="right">{t('columns.nonSuper')}</Th>
                <Th align="right">{t('columns.super')}</Th>
                <Th align="right">{t('columns.bridgeRequired')}</Th>
                <Th align="right">{t('columns.superRequired')}</Th>
                <Th align="right">{t('columns.shortfall')}</Th>
              </tr>
            </thead>
            <tbody className={TABLE_BODY_CLASS}>
              {projection.years.map((r) => {
                const isOpen = expanded.has(r.year);
                return (
                  <Fragment key={r.year}>
                    <tr
                      {...getRowHandlers(r)}
                      tabIndex={0}
                      aria-expanded={isOpen}
                      aria-label={t(isOpen ? 'collapseYear' : 'expandYear', { year: String(r.year) })}
                      onKeyDown={activateOnKey(() => toggle(r))}
                      className={`cursor-pointer ${HOVER_ROW_ON_CARD} ${INTERACTIVE_ROW_FOCUS_CLASS}`}
                    >
                      <Td>
                        <span className="inline-flex items-center gap-1">
                          <ChevronRightIcon
                            aria-hidden="true"
                            className={`h-4 w-4 transition-transform motion-reduce:transition-none ${
                              isOpen ? 'rotate-90' : ''
                            }`}
                          />
                          {r.year}
                        </span>
                      </Td>
                      <Td>{r.ages.join(t('ageSeparator'))}</Td>
                      <Td>
                        <Badge variant={r.phase === 'WORKING' ? 'blue' : r.phase === 'BRIDGING' ? 'amber' : 'green'}>
                          {t(`phases.${r.phase}`)}
                        </Badge>
                      </Td>
                      <Td align="right">{money(r.salary)}</Td>
                      <Td align="right">{money(r.otherIncome)}</Td>
                      <Td align="right">{money(r.incomeTax)}</Td>
                      <Td align="right">{money(r.investmentGrowth)}</Td>
                      <Td align="right">{money(r.investmentTax)}</Td>
                      <Td align="right">{money(r.superGrowth)}</Td>
                      <Td align="right">{money(r.expenses + r.mortgageRepayment)}</Td>
                      {hasChanges && <Td align="right">{changesTotal(r)}</Td>}
                      <Td align="right">{money(r.nonSuperStart)}</Td>
                      <Td align="right">{money(r.superStart)}</Td>
                      <Td align="right">{money(r.bridgeRequired)}</Td>
                      <Td align="right">{money(r.superRequired)}</Td>
                      <Td align="right">{r.shortfall === 0 ? t('none') : money(r.shortfall)}</Td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <Td colSpan={columnCount} className="bg-gray-50 dark:bg-gray-900/40">
                          <FireYearDetail row={r} adjustments={adjustments} />
                        </Td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
