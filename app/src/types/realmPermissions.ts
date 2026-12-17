/** Rôles dont une guilde règle les droits (SIMS-150) ; `owner` partage ceux de `admin`. */
export type ConfigurableRole = 'admin' | 'moderator' | 'member' | 'guest';

export const CONFIGURABLE_ROLES: ConfigurableRole[] = ['admin', 'moderator', 'member', 'guest'];

/** Droits d'un rôle dans la guilde. */
export interface RolePermissions {
  role: ConfigurableRole;
  /** Droits en vigueur : valeurs par défaut corrigées par la guilde. */
  permissions: Record<string, boolean>;
  defaults: Record<string, boolean>;
  /** Permissions que la guilde a changées. */
  customized: string[];
}

export interface RealmPermissionsMatrix {
  roles: RolePermissions[];
  /** Permissions qu'aucune guilde ne règle (gestion du royaume). */
  lockedPermissions: string[];
}
