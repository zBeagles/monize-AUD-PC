import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@/test/render';
import { FireExtraTaxes } from './FireExtraTaxes';
import { fireInputsFixture } from './fire-fixtures';
import type { FireInputs } from '@/types/fire';

const defaults: FireInputs = {
  ...fireInputsFixture(),
  medicareLevySurcharge: {
    applies: false,
    tiers: [
      { threshold: 0, rate: 0 },
      { threshold: 105000, rate: 0.01 },
    ],
  },
  division293: { threshold: 250000, rate: 0.15 },
};

describe('FireExtraTaxes', () => {
  it('turns the surcharge on for a scenario saved before it existed, with the default tiers', () => {
    const onChange = vi.fn();
    const older = { ...fireInputsFixture(), medicareLevySurcharge: undefined, division293: undefined };
    render(<FireExtraTaxes inputs={older} onChange={onChange} defaults={defaults} />);
    expect(screen.queryByText('Tier 1 starts above')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'No private hospital cover (the surcharge applies)' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ medicareLevySurcharge: { applies: true, tiers: defaults.medicareLevySurcharge!.tiers } }),
    );
  });

  it('shows the tiers while the surcharge applies and switches Division 293 off', () => {
    const onChange = vi.fn();
    const inputs = { ...defaults, medicareLevySurcharge: { ...defaults.medicareLevySurcharge!, applies: true } };
    render(<FireExtraTaxes inputs={inputs} onChange={onChange} defaults={defaults} />);
    expect(screen.getByText('Tier 2 starts above')).toBeInTheDocument();
    expect(screen.getByText('Income threshold')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Apply Division 293' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ division293: undefined }));
  });
});
