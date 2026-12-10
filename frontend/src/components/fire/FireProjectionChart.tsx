'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CARD_CLASS } from '@/components/ui/Card';
import { ChartActiveDot } from '@/components/ui/ChartActiveDot';
import { ChartTooltip } from '@/components/reports/ChartTooltip';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { chartColors } from '@/lib/chart-colors';
import { CHART_GRID_PROPS } from '@/lib/chart-style';
import type { FireProjection } from '@/types/fire';

interface FireProjectionChartProps {
  projection: FireProjection;
}

/**
 * Outside-super and super balances at the start of each year, stacked, with
 * the FIRE, preservation and super-must-last years marked.
 */
export function FireProjectionChart({ projection }: FireProjectionChartProps) {
  const t = useTranslations('fire.chart');
  const { formatCurrency, formatCurrencyAxis } = useNumberFormat();
  const data = useMemo(
    () =>
      projection.years.map((r) => ({
        year: r.year,
        nonSuper: r.nonSuperStart,
        super: r.superStart,
      })),
    [projection.years],
  );
  const { fireYear, preservationYear, superMustLastYear } = projection.summary;

  return (
    <section className={`${CARD_CLASS} p-4`}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t('help')}</p>
      <div className="mt-4 h-72" role="img" aria-label={t('ariaLabel')}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid {...CHART_GRID_PROPS} />
            <XAxis dataKey="year" tick={{ fill: chartColors.axis, fontSize: 12 }} stroke={chartColors.grid} />
            <YAxis
              tickFormatter={(v: number) => formatCurrencyAxis(v)}
              tick={{ fill: chartColors.axis, fontSize: 12 }}
              stroke={chartColors.grid}
              width={70}
            />
            <Tooltip
              content={
                <ChartTooltip formatValue={(v) => formatCurrency(v)} />
              }
            />
            <Area
              type="monotone"
              dataKey="nonSuper"
              name={t('nonSuper')}
              stackId="balance"
              stroke={chartColors.primary}
              fill={chartColors.primary}
              fillOpacity={0.25}
              activeDot={ChartActiveDot}
            />
            <Area
              type="monotone"
              dataKey="super"
              name={t('super')}
              stackId="balance"
              stroke={chartColors.income}
              fill={chartColors.income}
              fillOpacity={0.25}
              activeDot={ChartActiveDot}
            />
            {fireYear !== null && (
              <ReferenceLine
                x={fireYear}
                stroke={chartColors.warning}
                strokeDasharray="4 4"
                label={{ value: t('fireMarker'), fill: chartColors.axis, fontSize: 12, position: 'insideTopLeft' }}
              />
            )}
            <ReferenceLine
              x={preservationYear}
              stroke={chartColors.neutral}
              strokeDasharray="4 4"
              label={{ value: t('preservationMarker'), fill: chartColors.axis, fontSize: 12, position: 'insideTopRight' }}
            />
            <ReferenceLine
              x={superMustLastYear}
              stroke={chartColors.expense}
              strokeDasharray="4 4"
              label={{ value: t('superLastMarker'), fill: chartColors.axis, fontSize: 12, position: 'insideTopLeft' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
