'use client';

import { useTranslations } from 'next-intl';
import { TABLE_BODY_CLASS, TABLE_CLASS, Td, Th } from '@/components/ui/Table';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { sumMoney } from '@/lib/format';
import type { FireAdjustment, FireYearRow } from '@/types/fire';

interface FireYearDetailProps {
  row: FireYearRow;
  adjustments: FireAdjustment[];
}

interface Line {
  key: string;
  label: string;
  value: string;
}

interface Group {
  key: string;
  title: string;
  lines: Line[];
}

/**
 * Every working the projection used for one year, grouped as it is worked
 * out: income, tax, spending, each balance's movement, then the FIRE test.
 */
export function FireYearDetail({ row, adjustments }: FireYearDetailProps) {
  const t = useTranslations('fire.detail');
  const { formatCurrency } = useNumberFormat();
  const money = (v: number) => formatCurrency(v);
  const yesNo = (ok: boolean) => (ok ? t('yes') : t('no'));
  const line = (key: string, value: string, label = t(`lines.${key}`)): Line => ({ key, label, value });

  const changes = adjustments.flatMap((a, i) => {
    const amount = row.adjustmentAmounts[i] ?? null;
    return amount === null
      ? []
      : [line(`change-${i}`, money(amount), a.label.trim() || t('changeFallback', { number: i + 1 }))];
  });

  const groups: Group[] = [
    {
      key: 'income',
      title: t('groups.income'),
      lines: [line('salary', money(row.salary)), line('otherIncome', money(row.otherIncome))],
    },
    ...(changes.length > 0 ? [{ key: 'changes', title: t('groups.changes'), lines: changes }] : []),
    {
      key: 'tax',
      title: t('groups.tax'),
      lines: [
        line('incomeTax', money(row.incomeTax)),
        line('investmentTax', money(row.investmentTax)),
        line('medicareLevySurcharge', money(row.medicareLevySurcharge)),
        line('division293Tax', money(row.division293Tax)),
        line(
          'totalTax',
          money(sumMoney([row.incomeTax, row.investmentTax, row.medicareLevySurcharge, row.division293Tax])),
        ),
      ],
    },
    {
      key: 'spending',
      title: t('groups.spending'),
      lines: [line('expenses', money(row.expenses)), line('mortgageRepayment', money(row.mortgageRepayment))],
    },
    {
      key: 'nonSuper',
      title: t('groups.nonSuper'),
      lines: [
        line('nonSuperStart', money(row.nonSuperStart)),
        line('investmentGrowth', money(row.investmentGrowth)),
        line('nonSuperEnd', money(row.nonSuperEnd)),
      ],
    },
    {
      key: 'super',
      title: t('groups.super'),
      lines: [
        line('superStart', money(row.superStart)),
        line('superContributions', money(row.superContributions)),
        line('superWithdrawals', money(row.superWithdrawals)),
        line('superGrowth', money(row.superGrowth)),
        line('superEnd', money(row.superEnd)),
      ],
    },
    {
      key: 'test',
      title: t('groups.test'),
      lines: [
        line('bridgeRequired', money(row.bridgeRequired)),
        line('bridgeOk', yesNo(row.bridgeOk)),
        line('superAtPreservation', money(row.superAtPreservation)),
        line('superRequired', money(row.superRequired)),
        line('superOk', yesNo(row.superOk)),
        line('combinedOk', yesNo(row.combinedOk)),
        line('shortfall', row.shortfall === 0 ? t('none') : money(row.shortfall)),
      ],
    },
  ];

  return (
    <div className="mt-6">
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
        {t('title', { year: String(row.year), ages: row.ages.join(t('ageSeparator')) })}
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className={TABLE_CLASS} aria-label={t('ariaLabel', { year: String(row.year) })}>
          <thead>
            <tr>
              <Th>{t('columns.item')}</Th>
              <Th align="right">{t('columns.amount')}</Th>
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.key} className={TABLE_BODY_CLASS}>
              <tr>
                <Th scope="rowgroup" colSpan={2}>
                  {g.title}
                </Th>
              </tr>
              {g.lines.map((l) => (
                <tr key={l.key}>
                  <Td>{l.label}</Td>
                  <Td align="right">{l.value}</Td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
