'use client';

import { useTranslations } from 'next-intl';
import { TABLE_BODY_CLASS, TABLE_CLASS, Td, Th } from '@/components/ui/Table';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { sumMoney } from '@/lib/format';
import type { FireYearRow } from '@/types/fire';

interface FireYearDetailProps {
  row: FireYearRow;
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
  /** The group's total, shown last in bold. */
  subtotal?: Line;
}

/**
 * Every working the projection used for one year, in the order it is worked
 * out: taxable income, taxes, expenses, other and super, each with its subtotal,
 * then the FIRE test. The salary, income and spending a change moved are
 * split into the base figure and the change, as the server reports them.
 */
export function FireYearDetail({ row }: FireYearDetailProps) {
  const t = useTranslations('fire.detail');
  const { formatCurrency } = useNumberFormat();
  const money = (v: number) => formatCurrency(v);
  const yesNo = (ok: boolean) => (ok ? t('yes') : t('no'));
  const line = (key: string, value: string): Line => ({ key, label: t(`lines.${key}`), value });
  const subtotal = (amounts: number[]) => line('subtotal', money(sumMoney(amounts)));

  const salary = sumMoney([row.salary, -row.salaryChanges]);
  const otherIncome = sumMoney([row.otherIncome, -row.otherIncomeChanges]);
  const livingExpenses = sumMoney([row.expenses, -row.expenseChanges]);

  const groups: Group[] = [
    {
      key: 'taxableIncome',
      title: t('groups.taxableIncome'),
      lines: [
        line('salary', money(salary)),
        line('otherIncome', money(otherIncome)),
        line('salaryChanges', money(row.salaryChanges)),
        line('otherIncomeChanges', money(row.otherIncomeChanges)),
      ],
      subtotal: subtotal([row.salary, row.otherIncome]),
    },
    {
      key: 'taxes',
      title: t('groups.taxes'),
      lines: [
        line('incomeTax', money(row.incomeTax)),
        line('investmentTax', money(row.investmentTax)),
        line('medicareLevySurcharge', money(row.medicareLevySurcharge)),
        line('division293Tax', money(row.division293Tax)),
      ],
      subtotal: subtotal([row.incomeTax, row.investmentTax, row.medicareLevySurcharge, row.division293Tax]),
    },
    {
      key: 'expenses',
      title: t('groups.expenses'),
      lines: [
        line('expenses', money(livingExpenses)),
        line('expenseChanges', money(row.expenseChanges)),
        line('mortgageRepayment', money(row.mortgageRepayment)),
      ],
      subtotal: subtotal([row.expenses, row.mortgageRepayment]),
    },
    {
      key: 'other',
      title: t('groups.other'),
      lines: [
        line('salarySacrifice', money(row.salarySacrifice)),
        line('investmentGrowth', money(row.investmentGrowth)),
        line('nonSuperStart', money(row.nonSuperStart)),
      ],
      subtotal: subtotal([row.salarySacrifice, row.investmentGrowth, row.nonSuperStart]),
    },
    {
      key: 'super',
      title: t('groups.super'),
      lines: [
        line('superStart', money(row.superStart)),
        line('superContributions', money(row.superContributions)),
        line('superWithdrawals', money(-row.superWithdrawals)),
        line('superGrowth', money(row.superGrowth)),
      ],
      // The server's closing balance, which cannot fall below zero.
      subtotal: line('superEnd', money(row.superEnd)),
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
    <div className="py-1">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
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
              {g.subtotal && (
                <tr className="border-t-2 border-gray-300 font-semibold dark:border-gray-600">
                  <Td>{g.subtotal.label}</Td>
                  <Td align="right">{g.subtotal.value}</Td>
                </tr>
              )}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
