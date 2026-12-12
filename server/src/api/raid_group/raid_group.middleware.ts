import type { NextFunction, Request } from 'express';

import { validated } from '../../shared/middleware/validated';
import { RaidGroupNotFoundError } from './raid_group.errors';
import { groupBelongsToRealm } from './usecases';

/**
 * Vérifie que le groupe ciblé par :id appartient au royaume passé en query
 * (validés en amont par groupIdParam et realmScopeQuery) : checkPermission
 * contrôle les droits sur ce royaume, pas l'appartenance du groupe.
 *
 * @throws {RaidGroupNotFoundError} si le groupe n'existe pas ou sort du royaume
 */
export async function requireGroupInRealm(req: Request, _res: unknown, next: NextFunction) {
  const { id } = validated<{ id: number }>(req, 'params');
  const { realmId } = validated<{ realmId: number }>(req, 'query');

  if (!(await groupBelongsToRealm(id, realmId))) throw new RaidGroupNotFoundError();

  next();
}
