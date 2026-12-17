import { API_VERSION } from '../config/apiConstants';
import type {
  ConfigurableRole,
  RealmPermissionsMatrix,
  RolePermissions,
} from '../types/realmPermissions';
import { apiClient } from './api.client';

/** Droits des rôles propres à une guilde (SIMS-150). */
export const realmPermissionsService = {
  get: async (realmId: number): Promise<RealmPermissionsMatrix> => {
    const { data } = await apiClient.get(`${API_VERSION}/realm_permissions/${realmId}`);
    return data;
  },

  /** Seules les permissions envoyées changent. */
  updateRole: async (
    realmId: number,
    role: ConfigurableRole,
    permissions: Record<string, boolean>,
  ): Promise<RolePermissions> => {
    const { data } = await apiClient.put(
      `${API_VERSION}/realm_permissions/${realmId}/roles/${role}`,
      { permissions },
    );
    return data;
  },

  /** Rend au rôle ses droits par défaut. */
  resetRole: async (realmId: number, role: ConfigurableRole): Promise<RolePermissions> => {
    const { data } = await apiClient.delete(
      `${API_VERSION}/realm_permissions/${realmId}/roles/${role}`,
    );
    return data;
  },
};
