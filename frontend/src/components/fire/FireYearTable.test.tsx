import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@/test/render';
import { FireYearTable } from './FireYearTable';
import { fireProjectionFixture } from './fire-fixtures';
import type { FireAdjustment } from '@/types/fire';

vi.mock('@/hooks/useNumberFormat', async (importOriginal) => {
  const { numberFormatMockDefaults } = await import('@/test/number-format-mock');
  return {
    ...(await importOriginal<typeof import('@/hooks/useNumberFormat')>()),
    useNumberFormat: () => ({ ...numberFormatMockDefaults(), formatCurrency: (v: number) => `$${v}` }),
  };
});

const car: FireAdjustment = { label: 'Car', kind: 'EXPENSE', person: 0, fromYear: 2035, toYear: 2035, amount: 30000 };
const pension: FireAdjustment = { label: '', kind: 'OTHER_INCOME', person: 0, fromYear: 2045, toYear: null, amount: 20000 };

describe('FireYearTable', () => {
  it('splits income tax from investment tax and shows the growth that drives the balances', () => {
    render(<FireYearTable projection={fireProjectionFixture()} adjustments={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    for (const name of ['Income tax', 'Investment growth', 'Investment tax', 'Super growth']) {
      expect(screen.getByRole('columnheader', { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole('columnheader', { name: 'Changes over time' })).toBeNull();
    const first = screen.getAllByRole('row')[1];
    expect(within(first).getByText('$1000')).toBeInTheDocument();
    expect(within(first).getByText('$2000')).toBeInTheDocument();
    expect(within(first).getByText('$100')).toBeInTheDocument();
    expect(within(first).getByText('$1500')).toBeInTheDocument();
  });

  it('gives each change a sub-column filled only in the years it applies', () => {
    const projection = fireProjectionFixture();
    const years = projection.years.map((r, i) => ({
      ...r,
      adjustmentAmounts: [i === 1 ? 30000 : null, i === 2 ? 20000 : null],
    }));
    render(<FireYearTable projection={{ ...projection, years }} adjustments={[car, pension]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    expect(screen.getByRole('columnheader', { name: 'Changes over time' })).toHaveAttribute('colspan', '2');
    expect(screen.getByRole('columnheader', { name: 'Car' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Change 2' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row').slice(2);
    expect(within(rows[0]).queryByText('$30000')).toBeNull();
    expect(within(rows[1]).getByText('$30000')).toBeInTheDocument();
    expect(within(rows[2]).getByText('$20000')).toBeInTheDocument();
  });
});

describe('FireYearTable year detail', () => {
  it('shows every working for the year picked in the table', () => {
    const projection = fireProjectionFixture();
    const years = projection.years.map((r, i) =>
      i === 1 ? { ...r, medicareLevySurcharge: 450, division293Tax: 4875, adjustmentAmounts: [30000] } : r,
    );
    render(<FireYearTable projection={{ ...projection, years }} adjustments={[car]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    // The first year is shown until another is picked.
    expect(screen.getByRole('heading', { name: '2026 in detail (age 41)' })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('row').find((r) => within(r).queryByText('2035'))!);
    expect(screen.getByRole('heading', { name: '2035 in detail (age 50)' })).toBeInTheDocument();
    const detail = screen.getByRole('table', { name: 'Detailed workings for 2035' });
    const valueOf = (label: string) => within(within(detail).getByText(label).closest('tr')!).getAllByRole('cell')[1];
    expect(valueOf('Medicare levy surcharge (on all taxable income)')).toHaveTextContent('$450');
    expect(valueOf('Division 293 tax')).toHaveTextContent('$4875');
    expect(valueOf('Income tax and Medicare levy')).toHaveTextContent('$1000');
    expect(valueOf('Total tax')).toHaveTextContent('$6425');
    expect(valueOf('Car')).toHaveTextContent('$30000');
    expect(valueOf('Growth after earnings tax')).toHaveTextContent('$1500');
    expect(valueOf('Super alone is enough')).toHaveTextContent('Yes');
  });
});
