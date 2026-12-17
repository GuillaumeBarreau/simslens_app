/**
 * Permissions accordées par chaque rôle de royaume, d'après les fichiers de
 * rôles (shared/config/permissions/role_*.json), lus ici sans les modifier.
 *
 * Façade TypeScript de realmRolePermissions.core.js (SIMS-150), où vit la
 * logique pour que checkPermission.js puisse la charger. Les droits qu'une
 * guilde a réglés se lisent avec getRealmRolePermissions
 * (api/realm_permissions/realm_permissions.resolve).
 */

import { PERMISSIONS_BY_ROLE } from './realmRolePermissions.core';

export {
  applyOverrides,
  CONFIGURABLE_ROLES,
  type ConfigurableRole,
  defaultPermissions,
  isConfigurablePermission,
  LOCKED_PERMISSIONS,
  type PermissionOverride,
  permissionRole,
  PERMISSIONS_BY_ROLE,
} from './realmRolePermissions.core';

/**
 * Le rôle accorde-t-il cette permission par défaut ? Faux pour un rôle absent
 * ou inconnu. Ne tient pas compte des réglages de la guilde.
 */
export function roleHasPermission(role: string | null | undefined, permission: string): boolean {
  return !!role && PERMISSIONS_BY_ROLE[role]?.[permission] === true;
}
