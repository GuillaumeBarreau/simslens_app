import { API_VERSION } from '../config/apiConstants';
import type { GameVersionId } from '../config/gameVersions';
import type { Realm } from '../types/realm';
import { apiClient, getErrorStatus } from './api.client';

export interface CreateRealmPayload {
  /** Guild name (sent as `name` in the request body) */
  name: string;
  /** Retail : royaume ; WoW Forever : ruleset (normal, pvp, rp, rp-pvp). */
  server: string;
  region: string;
  ownerId?: string | number;
  /** Retail si absent. */
  gameVersion?: GameVersionId;
}

export interface RealmSettings {
  discordGuildId?: string | null;
  discordRaidCategoryId?: string | null;
  signupLockHours?: number;
  signupReminderHours?: number;
  confirmReminderHours?: number;
  /** Fuseau IANA des messages Discord (SIMS-204). */
  timezone?: string;
  /** Wishlists verrouillées par les officiers (SIMS-149). */
  wishlistLocked?: boolean;
}

export interface MyPermissions {
  role: string;
  permissions: Record<string, boolean>;
}

export const realmService = {
  /** Guilde de l'utilisateur dans une version du jeu (Retail par défaut). */
  checkUserRealm: async (gameVersion: GameVersionId = 'retail'): Promise<Realm | null> => {
    try {
      const { data } = await apiClient.get<Realm | { realm: null }>(`${API_VERSION}/realms/check`, {
        params: { gameVersion },
      });
      return data && 'id' in data ? data : null;
    } catch (error) {
      if (getErrorStatus(error) === 404) return null;
      throw error;
    }
  },

  create: async (payload: CreateRealmPayload): Promise<Realm> => {
    const { data } = await apiClient.post(`${API_VERSION}/realms`, payload);
    return data;
  },

  getMyPermissions: async (realmId: number): Promise<MyPermissions> => {
    const { data } = await apiClient.get(`${API_VERSION}/realms/${realmId}/my-permissions`);
    return data;
  },

  getRealm: async (realmId: number): Promise<Realm> => {
    const { data } = await apiClient.get(`${API_VERSION}/realms/${realmId}`);
    return data;
  },

  updateSettings: async (realmId: number, settings: RealmSettings): Promise<Realm> => {
    const { data } = await apiClient.patch(`${API_VERSION}/realms/${realmId}/settings`, settings);
    return data;
  },
};
