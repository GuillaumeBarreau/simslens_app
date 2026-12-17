import type { ConfigurableRole } from '../../shared/realmRolePermissions';

/** Droits d'un rôle dans une guilde (SIMS-150). */
export interface RolePermissions {
  role: ConfigurableRole;
  /** Droits en vigueur : valeurs par défaut corrigées par la guilde. */
  permissions: Record<string, boolean>;
  /** Valeurs par défaut (fichiers role_*.json). */
  defaults: Record<string, boolean>;
  /** Permissions que la guilde a changées, triées. */
  customized: string[];
}

export interface RealmPermissionsMatrix {
  roles: RolePermissions[];
  /** Permissions qu'aucune guilde ne règle (gestion du royaume). */
  lockedPermissions: string[];
}

export interface StoredOverride {
  role: string;
  permission: string;
  granted: boolean;
}
