import type { AssignCharactersPayload, GuildRoster } from '../types/guildRoster.types';
import { apiClient } from './api.client';

const BASE = '/1/guild-rosters';

/** Rosters de la guilde (SIMS-159). Les routes `/:id` lisent la guilde dans `realmId`. */
export const guildRosterService = {
  async list(realmId: number): Promise<GuildRoster[]> {
    const { data } = await apiClient.get(BASE, { params: { realmId } });
    return data;
  },

  async create(realmId: number, name: string): Promise<GuildRoster> {
    const { data } = await apiClient.post(BASE, { realmId, name });
    return data;
  },

  async rename(id: number, realmId: number, name: string): Promise<GuildRoster> {
    const { data } = await apiClient.put(`${BASE}/${id}`, { name }, { params: { realmId } });
    return data;
  },

  async remove(id: number, realmId: number): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`, { params: { realmId } });
  },

  async reorder(realmId: number, rosterIds: number[]): Promise<GuildRoster[]> {
    const { data } = await apiClient.put(`${BASE}/order`, { realmId, rosterIds });
    return data;
  },

  async assign(payload: AssignCharactersPayload): Promise<{ assigned: number }> {
    const { data } = await apiClient.put(`${BASE}/assignments`, payload);
    return data;
  },
};
