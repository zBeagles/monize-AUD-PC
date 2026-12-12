'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/Button';
import { CARD_CLASS } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { TABLE_BODY_CLASS, TABLE_CLASS, Td, Th } from '@/components/ui/Table';
import { ChartTooltip } from '@/components/reports/ChartTooltip';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { CHART_SERIES, chartColors } from '@/lib/chart-colors';
import { CHART_GRID_PROPS } from '@/lib/chart-style';
import { fireApi } from '@/lib/fire';
import { createLogger } from '@/lib/logger';
import type { FireProjection, FireScenario } from '@/types/fire';

const logger = createLogger('FireScenarioComparison');

interface FireScenarioComparisonProps {
  scenarios: FireScenario[];
}

interface Compared {
  scenario: FireScenario;
  /** null when this scenario's projection failed. */
  projection: FireProjection | null;
}

interface ComparisonState {
  /** The saved scenarios the comparison was computed from, serialised. */
  key: string;
  rows: Compared[];
}

/**
 * The saved scenarios side by side: each one's headline answers in a table
 * and its total balance over time on one chart. Shown only once there are two
 * or more, and only computed when opened.
 */
export function FireScenarioComparison({ scenarios }: FireScenarioComparisonProps) {
  const t = useTranslations('fire.compare');
  const { formatCurrency, formatCurrencyAxis, formatNumber } = useNumberFormat();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ComparisonState | null>(null);
  const key = useMemo(
    () => JSON.stringify(scenarios.map((s) => [s.id, s.name, s.inputs])),
    [scenarios],
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Promise.all(
      scenarios.map((scenario) =>
        fireApi
          .project(scenario.inputs)
          .then((projection): Compared => ({ scenario, projection }))
          .catch((error): Compared => {
            logger.error(error);
            return { scenario, projection: null };
          }),
      ),
    ).then((rows) => {
      if (!cancelled) setState({ key, rows });
    });
    return () => {
      cancelled = true;
    };
  }, [open, key, scenarios]);

  const rows = state?.key === key ? state.rows : null;

  // One row per year, one column per scenario: the total of both balances.
  const chartData = useMemo(() => {
    if (!rows) return [];
    const byYear = new Map<number, Record<string, number>>();
    rows.forEach(({ projection }, i) => {
      projection?.years.forEach((y) => {
        const point = byYear.get(y.year) ?? { year: y.year };
        point[`s${i}`] = y.nonSuperStart + y.superStart;
        byYear.set(y.year, point);
      });
    });
    return [...byYear.values()].sort((a, b) => a.year - b.year);
  }, [rows]);

  if (scenarios.length < 2) return null;

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('help')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? t('hide') : t('show')}
        </Button>
      </div>
      {open &&
        (!rows ? (
          <LoadingSpinner text={t('loading')} />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className={TABLE_CLASS}>
                <thead>
                  <tr>
                    <Th>{t('columns.scenario')}</Th>
                    <Th align="right">{t('columns.fireYear')}</Th>
                    <Th align="right">{t('columns.ageAtFire')}</Th>
                    <Th align="right">{t('columns.yearsToFire')}</Th>
                    <Th align="right">{t('columns.nonSuperAtPreservation')}</Th>
                    <Th align="right">{t('columns.fundsRunOut')}</Th>
                  </tr>
                </thead>
                <tbody className={TABLE_BODY_CLASS}>
                  {rows.map(({ scenario, projection }) => {
                    if (!projection) {
                      return (
                        <tr key={scenario.id}>
                          <Td>{scenario.name}</Td>
                          <Td colSpan={5} className="text-red-600 dark:text-red-400">
                            {t('failed')}
                          </Td>
                        </tr>
                      );
                    }
                    const s = projection.summary;
                    const reached = s.fireYear !== null;
                    return (
                      <tr key={scenario.id}>
                        <Td>{scenario.name}</Td>
                        <Td align="right">{reached ? String(s.fireYear) : t('notReached')}</Td>
                        <Td align="right">
                          {s.ageAtFire === null ? t('notReached') : formatNumber(s.ageAtFire, 0)}
                        </Td>
                        <Td align="right">
                          {s.yearsToFire === null ? t('notReached') : formatNumber(s.yearsToFire, 0)}
                        </Td>
                        <Td align="right">
                          {s.nonSuperAtPreservation === null
                            ? t('alreadyPreserved')
                            : formatCurrency(s.nonSuperAtPreservation)}
                        </Td>
                        <Td align="right">
                          {!reached
                            ? t('notReached')
                            : s.fundsRunOutYear === null
                              ? t('lasts')
                              : String(s.fundsRunOutYear)}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 h-72" role="img" aria-label={t('ariaLabel')}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                  <CartesianGrid {...CHART_GRID_PROPS} />
                  <XAxis dataKey="year" tick={{ fill: chartColors.axis, fontSize: 12 }} stroke={chartColors.grid} />
                  <YAxis
                    tickFormatter={(v: number) => formatCurrencyAxis(v)}
                    tick={{ fill: chartColors.axis, fontSize: 12 }}
                    stroke={chartColors.grid}
                    width={70}
                  />
                  <Tooltip content={<ChartTooltip formatValue={(v) => formatCurrency(v)} />} />
                  <Legend />
                  {rows.map(({ scenario }, i) => (
                    <Line
                      key={scenario.id}
                      type="monotone"
                      dataKey={`s${i}`}
                      name={scenario.name}
                      stroke={CHART_SERIES[i % CHART_SERIES.length]}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        ))}
    </section>
  );
}
