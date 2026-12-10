'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { Input } from '@/components/ui/Input';
import { MoneyField, PercentField, WholeField } from './FireFields';
import { MAX_FIRE_PEOPLE, type FireInputs, type FirePersonInputs } from '@/types/fire';

interface FirePeopleSectionProps {
  inputs: FireInputs;
  onChange: (inputs: FireInputs) => void;
  /** Today's figures for a second person, from the server's defaults. */
  newPerson: FirePersonInputs;
}

/** Each person's balances, salary and super rates; one or two people. */
export function FirePeopleSection({ inputs, onChange, newPerson }: FirePeopleSectionProps) {
  const t = useTranslations('fire.people');

  const setPerson = (index: number, changes: Partial<FirePersonInputs>) =>
    onChange({
      ...inputs,
      people: inputs.people.map((p, i) => (i === index ? { ...p, ...changes } : p)),
    });

  const addPerson = () => onChange({ ...inputs, people: [...inputs.people, newPerson] });

  const removeSecond = () =>
    onChange({
      ...inputs,
      people: inputs.people.slice(0, 1),
      firstPersonInvestmentShare: 1,
      // An income change for the person removed would name nobody.
      adjustments: inputs.adjustments.filter((a) => a.kind === 'EXPENSE' || a.person === 0),
    });

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('help')}</p>
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {inputs.people.map((person, index) => (
          <fieldset key={index} className="space-y-3">
            <legend className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('personLegend', { number: index + 1 })}
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                id={`fire-person-${index}-name`}
                label={t('name')}
                value={person.name}
                maxLength={60}
                onChange={(e) => setPerson(index, { name: e.target.value })}
              />
              <div>
                <label
                  htmlFor={`fire-person-${index}-birth`}
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                >
                  {t('birthDate')}
                </label>
                <DateInput
                  id={`fire-person-${index}-birth`}
                  value={person.birthDate}
                  onDateChange={(date) => setPerson(index, { birthDate: date })}
                />
              </div>
              <MoneyField
                label={t('nonSuperBalance')}
                value={person.nonSuperBalance}
                onChange={(v) => setPerson(index, { nonSuperBalance: v })}
              />
              <MoneyField
                label={t('superBalance')}
                value={person.superBalance}
                onChange={(v) => setPerson(index, { superBalance: v })}
              />
              <MoneyField
                label={t('salary')}
                value={person.salary}
                onChange={(v) => setPerson(index, { salary: v })}
              />
              <MoneyField
                label={t('otherIncome')}
                value={person.otherIncome}
                allowNegative
                onChange={(v) => setPerson(index, { otherIncome: v })}
              />
              <PercentField
                label={t('employerSuperRate')}
                value={person.employerSuperRate}
                onChange={(v) => setPerson(index, { employerSuperRate: v })}
              />
              <PercentField
                label={t('salarySacrificeRate')}
                value={person.salarySacrificeRate}
                onChange={(v) => setPerson(index, { salarySacrificeRate: v })}
              />
              <PercentField
                label={t('nonConcessionalRate')}
                value={person.nonConcessionalRate}
                onChange={(v) => setPerson(index, { nonConcessionalRate: v })}
              />
              <WholeField
                label={t('preservationAgeOverride')}
                value={person.preservationAgeOverride}
                min={40}
                max={80}
                onChange={(v) => setPerson(index, { preservationAgeOverride: v })}
              />
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {inputs.people.length < MAX_FIRE_PEOPLE ? (
          <Button variant="outline" onClick={addPerson}>
            {t('addPerson')}
          </Button>
        ) : (
          <>
            <div className="w-full sm:w-48">
              <PercentField
                label={t('firstPersonShare')}
                value={inputs.firstPersonInvestmentShare}
                onChange={(v) => onChange({ ...inputs, firstPersonInvestmentShare: v })}
              />
            </div>
            <Button variant="outline" onClick={removeSecond}>
              {t('removePerson')}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
