'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { TABLE_BODY_CLASS, TABLE_CLASS, Td, Th } from '@/components/ui/Table';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { FireProjection } from '@/types/fire';

interface FireYearTableProps {
  projection: FireProjection;
}

/** The workings, one row per year; folded away until asked for. */
export function FireYearTable({ projection }: FireYearTableProps) {
  const t = useTranslations('fire.table');
  const { formatCurrency } = useNumberFormat();
  const [open, setOpen] = useState(false);
  const money = (v: number) => formatCurrency(v);

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
        <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? t('hide') : t('show')}
        </Button>
      </div>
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
                <Th align="right">{t('columns.tax')}</Th>
                <Th align="right">{t('columns.spending')}</Th>
                <Th align="right">{t('columns.nonSuper')}</Th>
                <Th align="right">{t('columns.super')}</Th>
                <Th align="right">{t('columns.bridgeRequired')}</Th>
                <Th align="right">{t('columns.superRequired')}</Th>
                <Th align="right">{t('columns.shortfall')}</Th>
              </tr>
            </thead>
            <tbody className={TABLE_BODY_CLASS}>
              {projection.years.map((r) => (
                <tr key={r.year}>
                  <Td>{r.year}</Td>
                  <Td>{r.ages.join(t('ageSeparator'))}</Td>
                  <Td>
                    <Badge variant={r.phase === 'WORKING' ? 'blue' : r.phase === 'BRIDGING' ? 'amber' : 'green'}>
                      {t(`phases.${r.phase}`)}
                    </Badge>
                  </Td>
                  <Td align="right">{money(r.salary)}</Td>
                  <Td align="right">{money(r.otherIncome)}</Td>
                  <Td align="right">{money(r.incomeTax + r.investmentTax)}</Td>
                  <Td align="right">{money(r.expenses + r.mortgageRepayment)}</Td>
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
    </section>
  );
}
