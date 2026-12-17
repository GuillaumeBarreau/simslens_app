import { CONFIGURABLE_ROLES, LOCKED_PERMISSIONS } from '../../../shared/realmRolePermissions';
import { assertCheckedRealm } from '../../validation_settings/validation_settings.access';
import realmPermissionsRepo from '../realm_permissions.repository';
import type { RealmPermissionsMatrix } from '../realm_permissions.types';
import { buildRolePermissions } from './rolePermissions';

/** Droits de chaque rôle de la guilde (SIMS-150). */
export async function getRealmPermissions({
  realmId,
  checkedRealmId,
}: {
  realmId: number;
  checkedRealmId: number | undefined;
}): Promise<RealmPermissionsMatrix> {
  assertCheckedRealm(realmId, checkedRealmId);

  const overrides = await realmPermissionsRepo.findRealmOverrides(realmId);
  return {
    roles: CONFIGURABLE_ROLES.map((role) =>
      buildRolePermissions(
        role,
        overrides.filter((override) => override.role === role),
      ),
    ),
    lockedPermissions: [...LOCKED_PERMISSIONS].sort(),
  };
}
