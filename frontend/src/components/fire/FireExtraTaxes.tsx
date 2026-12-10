'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { MoneyField, PercentField } from './FireFields';
import {
  MAX_FIRE_TAX_BRACKETS,
  type FireDivision293Inputs,
  type FireInputs,
  type FireMedicareSurchargeInputs,
  type FireTaxBracket,
} from '@/types/fire';

interface FireExtraTaxesProps {
  inputs: FireInputs;
  onChange: (inputs: FireInputs) => void;
  /** The server's defaults, used when an older scenario first turns one on. */
  defaults: FireInputs;
}

/** A switched-off surcharge: what an older scenario without one is taken as. */
const NO_SURCHARGE: FireMedicareSurchargeInputs = { applies: false, tiers: [] };

/**
 * The Medicare levy surcharge (for a household without private hospital
 * cover) and Division 293 tax on concessional contributions.
 */
export function FireExtraTaxes({ inputs, onChange, defaults }: FireExtraTaxesProps) {
  const t = useTranslations('fire.tax');
  const surcharge = inputs.medicareLevySurcharge ?? NO_SURCHARGE;
  const setSurcharge = (changes: Partial<FireMedicareSurchargeInputs>) =>
    onChange({ ...inputs, medicareLevySurcharge: { ...surcharge, ...changes } });
  const setTier = (index: number, changes: Partial<FireTaxBracket>) =>
    setSurcharge({ tiers: surcharge.tiers.map((tier, i) => (i === index ? { ...tier, ...changes } : tier)) });
  const lastTier = surcharge.tiers[surcharge.tiers.length - 1];

  const div293 = inputs.division293 ?? null;
  const setDiv293 = (changes: Partial<FireDivision293Inputs>) =>
    div293 && onChange({ ...inputs, division293: { ...div293, ...changes } });
  const fallbackDiv293 = defaults.division293 ?? { threshold: 250000, rate: 0.15 };

  return (
    <>
      <h3 className="mt-6 text-sm font-medium text-gray-700 dark:text-gray-300">{t('surchargeTitle')}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('surchargeHelp')}</p>
      <div className="mt-2">
        <ToggleSwitch
          label={t('surchargeApplies')}
          checked={surcharge.applies}
          onChange={(applies) =>
            setSurcharge(
              applies && surcharge.tiers.length === 0
                ? { applies, tiers: defaults.medicareLevySurcharge?.tiers ?? [] }
                : { applies },
            )
          }
        />
      </div>
      {surcharge.applies && (
        <>
          <div className="mt-2 space-y-2">
            {surcharge.tiers.map((tier, index) => (
              <div key={index} className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
                <MoneyField
                  label={t('surchargeThreshold', { number: index + 1 })}
                  value={tier.threshold}
                  onChange={(v) => setTier(index, { threshold: v })}
                />
                <PercentField
                  label={t('surchargeRate', { number: index + 1 })}
                  value={tier.rate}
                  onChange={(v) => setTier(index, { rate: v })}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSurcharge({ tiers: surcharge.tiers.filter((_tier, i) => i !== index) })}
                  aria-label={t('removeSurchargeTier', { number: index + 1 })}
                >
                  {t('remove')}
                </Button>
              </div>
            ))}
          </div>
          {surcharge.tiers.length < MAX_FIRE_TAX_BRACKETS && (
            <Button
              className="mt-2"
              variant="outline"
              size="sm"
              onClick={() =>
                setSurcharge({
                  tiers: [
                    ...surcharge.tiers,
                    { threshold: lastTier ? lastTier.threshold : 0, rate: lastTier ? lastTier.rate : 0 },
                  ],
                })
              }
            >
              {t('addSurchargeTier')}
            </Button>
          )}
        </>
      )}

      <h3 className="mt-6 text-sm font-medium text-gray-700 dark:text-gray-300">{t('div293Title')}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('div293Help')}</p>
      <div className="mt-2">
        <ToggleSwitch
          label={t('div293Applies')}
          checked={div293 !== null}
          onChange={(on) => onChange({ ...inputs, division293: on ? fallbackDiv293 : undefined })}
        />
      </div>
      {div293 && (
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MoneyField
            label={t('div293Threshold')}
            value={div293.threshold}
            onChange={(v) => setDiv293({ threshold: v })}
          />
          <PercentField label={t('div293Rate')} value={div293.rate} onChange={(v) => setDiv293({ rate: v })} />
        </div>
      )}
    </>
  );
}
