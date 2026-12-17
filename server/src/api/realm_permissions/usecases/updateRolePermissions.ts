import { Permission } from '../../../shared/config/permissions/permissions';
import {
  applyOverrides,
  type ConfigurableRole,
  defaultPermissions,
  LOCKED_PERMISSIONS,
} from '../../../shared/realmRolePermissions';
import { assertCheckedRealm } from '../../validation_settings/validation_settings.access';
import { LockedPermissionError, UnknownPermissionError } from '../realm_permissions.errors';
import realmPermissionsRepo from '../realm_permissions.repository';
import type { RolePermissions } from '../realm_permissions.types';
import { buildRolePermissions } from './rolePermissions';

const ALL_PERMISSIONS: ReadonlySet<string> = new Set(Object.values(Permission));

interface RoleInput {
  realmId: number;
  checkedRealmId: number | undefined;
  role: ConfigurableRole;
}

/**
 * Change des droits d'un rôle de la guilde (SIMS-150). Seules les permissions
 * envoyées changent ; une valeur égale au défaut efface le réglage, de sorte
 * que seuls les écarts restent enregistrés.
 *
 * @throws {UnknownPermissionError | LockedPermissionError} rien n'est enregistré
 */
export async function updateRolePermissions({
  realmId,
  checkedRealmId,
  role,
  permissions,
}: RoleInput & { permissions: Record<string, boolean> }): Promise<RolePermissions> {
  assertCheckedRealm(realmId, checkedRealmId);

  for (const permission of Object.keys(permissions)) {
    if (!ALL_PERMISSIONS.has(permission)) throw new UnknownPermissionError(permission);
    if (LOCKED_PERMISSIONS.has(permission)) throw new LockedPermissionError(permission);
  }

  const defaults = defaultPermissions(role);
  const current = await realmPermissionsRepo.findRoleOverrides(realmId, role);
  const wanted = applyOverrides(
    applyOverrides(defaults, current),
    Object.entries(permissions).map(([permission, granted]) => ({ permission, granted })),
  );
  const overrides = Object.entries(wanted)
    .filter(([permission, granted]) => granted !== (defaults[permission] === true))
    .map(([permission, granted]) => ({ permission, granted }));

  await realmPermissionsRepo.replaceRoleOverrides(realmId, role, overrides);
  return buildRolePermissions(role, overrides);
}

/** Rend à un rôle ses droits par défaut (SIMS-150). */
export async function resetRolePermissions({
  realmId,
  checkedRealmId,
  role,
}: RoleInput): Promise<RolePermissions> {
  assertCheckedRealm(realmId, checkedRealmId);

  await realmPermissionsRepo.replaceRoleOverrides(realmId, role, []);
  return buildRolePermissions(role, []);
}
