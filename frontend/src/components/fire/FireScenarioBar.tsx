'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { fireApi, returnMixIsComplete } from '@/lib/fire';
import { getErrorMessage } from '@/lib/errors';
import type { FireInputs, FireScenario } from '@/types/fire';

interface FireScenarioBarProps {
  scenarios: FireScenario[];
  selectedId: string | null;
  inputs: FireInputs;
  onSelect: (id: string | null) => void;
  onSaved: (scenario: FireScenario) => void;
  onDeleted: (id: string) => void;
}

const NEW_VALUE = '';

/** Pick, save, save as and delete scenarios (the spreadsheet's options). */
export function FireScenarioBar({
  scenarios,
  selectedId,
  inputs,
  onSelect,
  onSaved,
  onDeleted,
}: FireScenarioBarProps) {
  const t = useTranslations('fire.scenarios');
  const selected = scenarios.find((s) => s.id === selectedId) ?? null;
  const [name, setName] = useState(selected ? selected.name : '');
  const [nameFor, setNameFor] = useState<string | null>(selectedId);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // The name field follows the selected scenario (info from previous render).
  if (nameFor !== selectedId) {
    setNameFor(selectedId);
    setName(selected ? selected.name : '');
  }

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && returnMixIsComplete(inputs) && !busy;

  const run = async (action: () => Promise<FireScenario>, success: string) => {
    setBusy(true);
    try {
      const saved = await action();
      toast.success(success);
      onSaved(saved);
    } catch (error) {
      toast.error(getErrorMessage(error, t('saveFailed')));
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    selected
      ? run(() => fireApi.updateScenario(selected.id, { name: trimmed, inputs }), t('saved'))
      : run(() => fireApi.createScenario(trimmed, inputs), t('saved'));

  const saveAsNew = () => run(() => fireApi.createScenario(trimmed, inputs), t('saved'));

  const remove = async () => {
    if (!selected) return;
    setConfirming(false);
    setBusy(true);
    try {
      await fireApi.deleteScenario(selected.id);
      toast.success(t('deleted'));
      onDeleted(selected.id);
    } catch (error) {
      toast.error(getErrorMessage(error, t('deleteFailed')));
    } finally {
      setBusy(false);
    }
  };

  const options = [
    { value: NEW_VALUE, label: t('unsaved') },
    ...scenarios.map((s) => ({ value: s.id, label: s.name })),
  ];

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <Select
            id="fire-scenario-select"
            label={t('scenario')}
            options={options}
            value={selectedId ?? NEW_VALUE}
            onChange={(e) => onSelect(e.target.value === NEW_VALUE ? null : e.target.value)}
          />
        </div>
        <div className="w-full sm:w-64">
          <Input
            id="fire-scenario-name"
            label={t('name')}
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button className="w-full sm:w-auto" onClick={save} disabled={!canSave}>
          {t('save')}
        </Button>
        {selected && (
          <>
            <Button
              className="w-full sm:w-auto"
              variant="outline"
              onClick={saveAsNew}
              disabled={!canSave || trimmed.toLowerCase() === selected.name.toLowerCase()}
            >
              {t('saveAsNew')}
            </Button>
            <Button
              className="w-full sm:w-auto"
              variant="danger"
              onClick={() => setConfirming(true)}
              disabled={busy}
            >
              {t('delete')}
            </Button>
          </>
        )}
      </div>
      <ConfirmDialog
        isOpen={confirming}
        title={t('deleteTitle')}
        message={t('deleteMessage', { name: selected ? selected.name : '' })}
        confirmLabel={t('delete')}
        variant="danger"
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
