import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@/test/render';
import { FireScenarioComparison } from './FireScenarioComparison';
import { fireInputsFixture, fireProjectionFixture } from './fire-fixtures';
import type { FireScenario } from '@/types/fire';

const project = vi.fn();
vi.mock('@/lib/fire', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/fire')>()),
  fireApi: { project: (...a: unknown[]) => project(...a) },
}));

function scenario(id: string, name: string, annualExpenses: number): FireScenario {
  return { id, name, inputs: { ...fireInputsFixture(), annualExpenses }, createdAt: '', updatedAt: '' };
}

describe('FireScenarioComparison', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('is not offered with fewer than two saved scenarios', () => {
    render(<FireScenarioComparison scenarios={[scenario('a', 'Lean', 40000)]} />);
    expect(screen.queryByRole('button', { name: 'Compare' })).toBeNull();
  });

  it('projects every saved scenario and lists each one\'s answers', async () => {
    const lean = scenario('a', 'Lean', 40000);
    const fat = scenario('b', 'Fat', 120000);
    project.mockImplementation((inputs: { annualExpenses: number }) =>
      inputs.annualExpenses === 40000
        ? Promise.resolve(fireProjectionFixture({ fireYear: 2031 }))
        : Promise.resolve(fireProjectionFixture({ fireYear: null, yearsToFire: null, ageAtFire: null })),
    );
    render(<FireScenarioComparison scenarios={[lean, fat]} />);
    expect(project).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    });
    expect(project).toHaveBeenCalledWith(lean.inputs);
    expect(project).toHaveBeenCalledWith(fat.inputs);
    expect(await screen.findByRole('cell', { name: 'Lean' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '2031' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'Not reached' }).length).toBeGreaterThan(0);
  });

  it('says which scenario could not be projected instead of leaving it blank', async () => {
    project.mockResolvedValueOnce(fireProjectionFixture()).mockRejectedValueOnce(new Error('down'));
    render(<FireScenarioComparison scenarios={[scenario('a', 'Lean', 40000), scenario('b', 'Fat', 120000)]} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    });
    expect(
      await screen.findByText('This scenario could not be projected. Open it to check its assumptions.'),
    ).toBeInTheDocument();
  });
});
