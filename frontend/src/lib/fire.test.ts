import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from './api';
import { fireApi, returnMixIsComplete, returnMixTotal } from './fire';
import type { FireInputs } from '@/types/fire';

vi.mock('./api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

const inputs = {
  returnMix: {
    frankedDividends: 0.2,
    unfrankedIncome: 0.1,
    discountedGains: 0,
    undiscountedGains: 0,
    unrealisedGains: 0.7,
  },
} as FireInputs;

describe('fireApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls each endpoint', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: 'd' });
    vi.mocked(apiClient.post).mockResolvedValue({ data: 'p' });
    vi.mocked(apiClient.patch).mockResolvedValue({ data: 'u' });
    vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined });

    await expect(fireApi.getDefaults()).resolves.toBe('d');
    expect(apiClient.get).toHaveBeenCalledWith('/fire/defaults');
    await expect(fireApi.listScenarios()).resolves.toBe('d');
    expect(apiClient.get).toHaveBeenCalledWith('/fire/scenarios');
    await expect(fireApi.project(inputs)).resolves.toBe('p');
    expect(apiClient.post).toHaveBeenCalledWith('/fire/projection', inputs);
    await fireApi.createScenario('A', inputs);
    expect(apiClient.post).toHaveBeenCalledWith('/fire/scenarios', { name: 'A', inputs });
    await expect(fireApi.updateScenario('s-1', { name: 'B' })).resolves.toBe('u');
    expect(apiClient.patch).toHaveBeenCalledWith('/fire/scenarios/s-1', { name: 'B' });
    await fireApi.deleteScenario('s-1');
    expect(apiClient.delete).toHaveBeenCalledWith('/fire/scenarios/s-1');
  });
});

describe('returnMix', () => {
  it('adds the parts and accepts only 100%', () => {
    expect(returnMixTotal(inputs)).toBeCloseTo(1, 10);
    expect(returnMixIsComplete(inputs)).toBe(true);
    const short = { returnMix: { ...inputs.returnMix, unrealisedGains: 0.6 } } as FireInputs;
    expect(returnMixIsComplete(short)).toBe(false);
  });
});
