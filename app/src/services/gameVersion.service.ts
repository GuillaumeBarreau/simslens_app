import { API_VERSION } from '../config/apiConstants';
import type { GameVersionDefinition } from '../config/gameVersions';
import { apiClient } from './api.client';

export const gameVersionService = {
  /** Configuration publique des versions du jeu (GET /1/game-versions). */
  async list(): Promise<GameVersionDefinition[]> {
    const { data } = await apiClient.get<GameVersionDefinition[]>(`${API_VERSION}/game-versions`);
    return data;
  },
};
