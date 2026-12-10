'use client';

import { useState } from 'react';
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
import type { FireAdjustment, FireProjection, FireYearRow } from '@/types/fire';

interface FireYearTableProps {
  projection: FireProjection;
  /** The dated changes the projection was computed with, for their sub-columns. */
  adjustments: FireAdjustment[];
}

/** The workings, one row per year; folded away until asked for. */
export function FireYearTable({ projection, adjustments }: FireYearTableProps) {
  const t = useTranslations('fire.table');
  const { formatCurrency } = useNumberFormat();
  const [open, setOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  // A year no longer projected (the start moved on) falls back to the first.
  const selected =
    projection.years.find((r) => r.year === selectedYear) ?? projection.years[0] ?? null;
  const select = (r: FireYearRow) => setSelectedYear(r.year);
  const { getRowHandlers } = useRowPress({ onClick: select, onOpenActions: select });
  const money = (v: number) => formatCurrency(v);
  const hasChanges = adjustments.length > 0;
  // With changes, the header is two rows: the changes' group over one sub-column each.
  const span = hasChanges ? 2 : undefined;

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
                <Th rowSpan={span}>{t('columns.year')}</Th>
                <Th rowSpan={span}>{t('columns.age')}</Th>
                <Th rowSpan={span}>{t('columns.phase')}</Th>
                <Th rowSpan={span} align="right">{t('columns.salary')}</Th>
                <Th rowSpan={span} align="right">{t('columns.otherIncome')}</Th>
                <Th rowSpan={span} align="right">{t('columns.incomeTax')}</Th>
                <Th rowSpan={span} align="right">{t('columns.investmentGrowth')}</Th>
                <Th rowSpan={span} align="right">{t('columns.investmentTax')}</Th>
                <Th rowSpan={span} align="right">{t('columns.superGrowth')}</Th>
                <Th rowSpan={span} align="right">{t('columns.spending')}</Th>
                {hasChanges && (
                  <Th colSpan={adjustments.length} align="center">
                    {t('columns.changes')}
                  </Th>
                )}
                <Th rowSpan={span} align="right">{t('columns.nonSuper')}</Th>
                <Th rowSpan={span} align="right">{t('columns.super')}</Th>
                <Th rowSpan={span} align="right">{t('columns.bridgeRequired')}</Th>
                <Th rowSpan={span} align="right">{t('columns.superRequired')}</Th>
                <Th rowSpan={span} align="right">{t('columns.shortfall')}</Th>
              </tr>
              {hasChanges && (
                <tr>
                  {adjustments.map((a, i) => (
                    <Th key={i} align="right">
                      {a.label.trim() || t('changeFallback', { number: i + 1 })}
                    </Th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody className={TABLE_BODY_CLASS}>
              {projection.years.map((r) => (
                <tr
                  key={r.year}
                  {...getRowHandlers(r)}
                  tabIndex={0}
                  aria-current={selected?.year === r.year ? 'true' : undefined}
                  onKeyDown={activateOnKey(() => select(r))}
                  className={`cursor-pointer ${HOVER_ROW_ON_CARD} ${INTERACTIVE_ROW_FOCUS_CLASS} ${
                    selected?.year === r.year ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                  }`}
                >
                  <Td>{r.year}</Td>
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
                  {hasChanges &&
                    adjustments.map((_a, i) => {
                      const amount = r.adjustmentAmounts[i] ?? null;
                      return (
                        <Td key={i} align="right">
                          {amount === null ? '' : money(amount)}
                        </Td>
                      );
                    })}
                  <Td align="right">{money(r.nonSuperStart)}</Td>
                  <Td align="right">{money(r.superStart)}</Td>
                  <Td align="right">{money(r.bridgeRequired)}</Td>
                  <Td align="right">{money(r.superRequired)}</Td>
                  <Td align="right">{r.shortfall === 0 ? t('none') : money(r.shortfall)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && selected && <FireYearDetail row={selected} adjustments={adjustments} />}
    </section>
  );
}
