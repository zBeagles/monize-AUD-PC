import apiClient from './api';
import type { FireInputs, FireProjection, FireScenario } from '@/types/fire';

/** The FIRE projection and saved scenarios (docs/specs/fire-projection.md). */
export const fireApi = {
  getDefaults: async (): Promise<FireInputs> => {
    const response = await apiClient.get<FireInputs>('/fire/defaults');
    return response.data;
  },

  project: async (inputs: FireInputs): Promise<FireProjection> => {
    const response = await apiClient.post<FireProjection>('/fire/projection', inputs);
    return response.data;
  },

  listScenarios: async (): Promise<FireScenario[]> => {
    const response = await apiClient.get<FireScenario[]>('/fire/scenarios');
    return response.data;
  },

  createScenario: async (name: string, inputs: FireInputs): Promise<FireScenario> => {
    const response = await apiClient.post<FireScenario>('/fire/scenarios', { name, inputs });
    return response.data;
  },

  updateScenario: async (
    id: string,
    data: { name?: string; inputs?: FireInputs },
  ): Promise<FireScenario> => {
    const response = await apiClient.patch<FireScenario>(`/fire/scenarios/${id}`, data);
    return response.data;
  },

  deleteScenario: async (id: string): Promise<void> => {
    await apiClient.delete(`/fire/scenarios/${id}`);
  },
};

/** Whether the parts of the return add up to 100% (the server refuses otherwise). */
export function returnMixTotal(inputs: FireInputs): number {
  const m = inputs.returnMix;
  return (
    m.frankedDividends + m.unfrankedIncome + m.discountedGains + m.undiscountedGains + m.unrealisedGains
  );
}

export function returnMixIsComplete(inputs: FireInputs): boolean {
  return Math.abs(returnMixTotal(inputs) - 1) <= 0.000001;
}
