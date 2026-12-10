'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { MoneyField, WholeField } from './FireFields';
import {
  FIRE_ADJUSTMENT_KINDS,
  MAX_FIRE_ADJUSTMENTS,
  type FireAdjustment,
  type FireAdjustmentKind,
  type FireInputs,
} from '@/types/fire';

interface FireAdjustmentsSectionProps {
  inputs: FireInputs;
  onChange: (inputs: FireInputs) => void;
  /** The first projected year, where a new change starts. */
  startYear: number;
}

/**
 * Dated changes to spending, salary or other income: a big holiday, a pension
 * that starts, spending that falls at 70. Each adds its amount to the base
 * figure every year from its first year to its last.
 */
export function FireAdjustmentsSection({ inputs, onChange, startYear }: FireAdjustmentsSectionProps) {
  const t = useTranslations('fire.adjustments');
  const setAdjustment = (index: number, changes: Partial<FireAdjustment>) =>
    onChange({
      ...inputs,
      adjustments: inputs.adjustments.map((a, i) => (i === index ? { ...a, ...changes } : a)),
    });

  const kindOptions = FIRE_ADJUSTMENT_KINDS.map((kind) => ({ value: kind, label: t(`kinds.${kind}`) }));
  const personOptions = inputs.people.map((p, i) => ({
    value: String(i),
    label: p.name || t('personFallback', { number: i + 1 }),
  }));

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('help')}</p>
      {inputs.adjustments.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{t('none')}</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {inputs.adjustments.map((adjustment, index) => (
            <li
              key={index}
              className="grid grid-cols-1 items-end gap-3 border-t border-gray-200 pt-3 first:border-t-0 first:pt-0 dark:border-gray-700 sm:grid-cols-2 lg:grid-cols-7"
            >
              <div className="lg:col-span-2">
                <Input
                  id={`fire-adjustment-${index}-label`}
                  label={t('label')}
                  value={adjustment.label}
                  maxLength={100}
                  onChange={(e) => setAdjustment(index, { label: e.target.value })}
                />
              </div>
              <Select
                id={`fire-adjustment-${index}-kind`}
                label={t('kind')}
                options={kindOptions}
                value={adjustment.kind}
                onChange={(e) => setAdjustment(index, { kind: e.target.value as FireAdjustmentKind })}
              />
              {adjustment.kind === 'EXPENSE' || inputs.people.length < 2 ? (
                <div className="hidden lg:block" />
              ) : (
                <Select
                  id={`fire-adjustment-${index}-person`}
                  label={t('person')}
                  options={personOptions}
                  value={String(adjustment.person)}
                  onChange={(e) => setAdjustment(index, { person: Number(e.target.value) })}
                />
              )}
              <WholeField
                label={t('fromYear')}
                value={adjustment.fromYear}
                min={1900}
                max={2200}
                onChange={(v) => setAdjustment(index, { fromYear: v === null ? startYear : v })}
              />
              <WholeField
                label={t('toYear')}
                value={adjustment.toYear}
                min={1900}
                max={2200}
                onChange={(v) => setAdjustment(index, { toYear: v })}
              />
              <div className="flex items-end gap-2">
                <MoneyField
                  label={t('amount')}
                  value={adjustment.amount}
                  allowNegative
                  onChange={(v) => setAdjustment(index, { amount: v })}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onChange({ ...inputs, adjustments: inputs.adjustments.filter((_a, i) => i !== index) })
                  }
                  aria-label={t('removeOne', { label: adjustment.label || t('untitled') })}
                >
                  {t('remove')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {inputs.adjustments.length < MAX_FIRE_ADJUSTMENTS && (
        <Button
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({
              ...inputs,
              adjustments: [
                ...inputs.adjustments,
                { label: '', kind: 'EXPENSE', person: 0, fromYear: startYear, toYear: startYear, amount: 0 },
              ],
            })
          }
        >
          {t('add')}
        </Button>
      )}
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t('toYearHelp')}</p>
    </section>
  );
}
