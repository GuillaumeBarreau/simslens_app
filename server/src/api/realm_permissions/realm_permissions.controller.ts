import type { Request, Response } from 'express';

import { validated } from '../../shared/middleware/validated';
import type { ConfigurableRole } from '../../shared/realmRolePermissions';
import * as usecases from './usecases';

/**
 * Le royaume :realmId de l'URL est rattaché par les usecases à celui que
 * checkPermission a vérifié (req.realmId), comme pour validation_settings.
 */

type RealmParams = { realmId: number };
type RoleParams = RealmParams & { role: ConfigurableRole };

export async function getPermissions(req: Request, res: Response) {
  const { realmId } = validated<RealmParams>(req, 'params');
  res.json(await usecases.getRealmPermissions({ realmId, checkedRealmId: req.realmId }));
}

export async function updateRolePermissions(req: Request, res: Response) {
  const { realmId, role } = validated<RoleParams>(req, 'params');
  const { permissions } = validated<{ permissions: Record<string, boolean> }>(req, 'body');
  res.json(
    await usecases.updateRolePermissions({
      realmId,
      checkedRealmId: req.realmId,
      role,
      permissions,
    }),
  );
}

export async function resetRolePermissions(req: Request, res: Response) {
  const { realmId, role } = validated<RoleParams>(req, 'params');
  res.json(await usecases.resetRolePermissions({ realmId, checkedRealmId: req.realmId, role }));
}
