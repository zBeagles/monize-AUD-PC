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

  it('shows the changes over time as one net total, with no column per change', () => {
    const projection = fireProjectionFixture();
    const years = projection.years.map((r, i) => ({
      ...r,
      adjustmentAmounts: [i === 1 || i === 2 ? 30000 : null, i === 2 ? 20000 : null],
    }));
    render(<FireYearTable projection={{ ...projection, years }} adjustments={[car, pension]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    const header = screen.getByRole('columnheader', { name: 'Changes over time' });
    expect(header).not.toHaveAttribute('colspan');
    expect(screen.queryByRole('columnheader', { name: 'Car' })).toBeNull();
    expect(screen.queryByRole('columnheader', { name: 'Change 2' })).toBeNull();
    const changesCol = screen.getAllByRole('columnheader').indexOf(header);
    const changesIn = (year: string) =>
      within(screen.getByRole('row', { name: new RegExp(`workings for ${year}`) })).getAllByRole('cell')[changesCol];
    expect(changesIn('2026')).toHaveTextContent(/^$/);
    // Spending counts against the year.
    expect(changesIn('2035')).toHaveTextContent('$-30000');
    // Income added and spending taken away net to one figure.
    expect(changesIn('2045')).toHaveTextContent('$-10000');
  });
});

describe('FireYearTable year detail', () => {
  const detailedProjection = () => {
    const projection = fireProjectionFixture();
    const years = projection.years.map((r, i) =>
      i === 1
        ? {
            ...r,
            salary: 130000,
            salaryChanges: 10000,
            otherIncome: 5000,
            otherIncomeChanges: 5000,
            salarySacrifice: 13000,
            expenses: 90000,
            expenseChanges: 30000,
            mortgageRepayment: 12000,
            superContributions: 20000,
            superWithdrawals: 4000,
            medicareLevySurcharge: 450,
            division293Tax: 4875,
            adjustmentAmounts: [30000],
          }
        : r,
    );
    return { ...projection, years };
  };

  it('opens a year\'s full workings directly beneath its row', () => {
    render(<FireYearTable projection={detailedProjection()} adjustments={[car]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    // Nothing is open until a year is picked.
    expect(screen.queryByRole('table', { name: /Detailed workings/ })).toBeNull();

    const row = screen.getByRole('row', { name: 'Show the workings for 2035' });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(row).toHaveAccessibleName('Hide the workings for 2035');

    const detail = screen.getByRole('table', { name: 'Detailed workings for 2035' });
    // The detail sits in the row straight after the year it belongs to.
    expect(row.nextElementSibling).toContainElement(detail);
    expect(screen.getByRole('heading', { name: '2035 in detail (age 50)' })).toBeInTheDocument();
    // Each section is a row group: its heading, its lines, then its subtotal.
    const section = (title: string) =>
      within(detail)
        .getAllByRole('rowgroup')
        .find((g) => within(g).queryByRole('rowheader', { name: title }) !== null)!;
    const linesOf = (title: string) =>
      within(section(title))
        .getAllByRole('row')
        .slice(1)
        .map((r) => within(r).getAllByRole('cell').map((c) => c.textContent));
    expect(
      within(detail)
        .getAllByRole('rowheader')
        .map((h) => h.textContent),
    ).toEqual(['Taxable income', 'Taxes', 'Expenses', 'Other', 'Super', 'FIRE test']);
    expect(linesOf('Taxable income')).toEqual([
      ['Salary', '$120000'],
      ['Other income', '$0'],
      ['Changes over time: salary', '$10000'],
      ['Changes over time: other income', '$5000'],
      ['Subtotal', '$135000'],
    ]);
    expect(linesOf('Taxes')).toEqual([
      ['Income tax and Medicare levy', '$1000'],
      ['Investment tax', '$100'],
      ['Medicare levy surcharge (on all taxable income)', '$450'],
      ['Division 293 tax', '$4875'],
      ['Subtotal', '$6425'],
    ]);
    expect(linesOf('Expenses')).toEqual([
      ['Living expenses', '$60000'],
      ['Changes over time: spending', '$30000'],
      ['Mortgage repayments', '$12000'],
      ['Subtotal', '$102000'],
    ]);
    expect(linesOf('Other')).toEqual([
      ['Salary sacrificed to super', '$13000'],
      ['Investment growth outside super', '$2000'],
      ['Outside super balance at start of year', '$100000'],
      ['Subtotal', '$115000'],
    ]);
    expect(linesOf('Super')).toEqual([
      ['Start of year', '$150000'],
      ['Contributions after contributions tax', '$20000'],
      ['Withdrawals', '$-4000'],
      ['Growth after earnings tax', '$1500'],
      ['End of year', '$160000'],
    ]);
    expect(linesOf('FIRE test')).toContainEqual(['Super alone is enough', 'Yes']);
  });

  it('keeps several years open at once and closes each on a second click', () => {
    render(<FireYearTable projection={detailedProjection()} adjustments={[car]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    fireEvent.click(screen.getByRole('row', { name: 'Show the workings for 2026' }));
    fireEvent.click(screen.getByRole('row', { name: 'Show the workings for 2035' }));
    expect(screen.getByRole('table', { name: 'Detailed workings for 2026' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Detailed workings for 2035' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('row', { name: 'Hide the workings for 2026' }));
    expect(screen.queryByRole('table', { name: 'Detailed workings for 2026' })).toBeNull();
    expect(screen.getByRole('table', { name: 'Detailed workings for 2035' })).toBeInTheDocument();
  });

  it('opens and closes a year from the keyboard', () => {
    render(<FireYearTable projection={detailedProjection()} adjustments={[car]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show workings' }));
    const row = screen.getByRole('row', { name: 'Show the workings for 2035' });
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(screen.getByRole('table', { name: 'Detailed workings for 2035' })).toBeInTheDocument();
    fireEvent.keyDown(row, { key: ' ' });
    expect(screen.queryByRole('table', { name: 'Detailed workings for 2035' })).toBeNull();
  });
});
