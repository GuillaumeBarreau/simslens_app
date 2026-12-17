import {
  applyOverrides,
  type ConfigurableRole,
  defaultPermissions,
  type PermissionOverride,
} from '../../../shared/realmRolePermissions';
import type { RolePermissions } from '../realm_permissions.types';

/** Droits d'un rôle : valeurs par défaut, droits en vigueur et écarts. */
export function buildRolePermissions(
  role: ConfigurableRole,
  overrides: readonly PermissionOverride[],
): RolePermissions {
  const defaults = defaultPermissions(role);
  const permissions = applyOverrides(defaults, overrides);
  const customized = Object.keys(permissions)
    .filter((permission) => permissions[permission] !== (defaults[permission] === true))
    .sort();
  return { role, permissions, defaults, customized };
}
