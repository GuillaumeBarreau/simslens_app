import type { Request, Response } from 'express';

import { AppError } from '../../shared/errors/AppError';
import { validated } from '../../shared/middleware/validated';
import * as usecases from './usecases';

/**
 * Guilde contrôlée par checkPermission : seul lui pose `req.realmRole`
 * (injectRealmId pose `req.realmId` sans vérification).
 */
function checkedRealmId(req: Request): number {
  if (!req.realmRole || !req.realmId) {
    throw new AppError('Route without checkPermission: no checked realm', 500, {
      code: 'unchecked_realm',
    });
  }
  return req.realmId;
}

export async function list(req: Request, res: Response) {
  validated(req, 'query');
  res.json(await usecases.listRosters(checkedRealmId(req)));
}

export async function create(req: Request, res: Response) {
  const { name } = validated<{ name: string }>(req, 'body');
  res.status(201).json(await usecases.createRoster(checkedRealmId(req), name));
}

export async function rename(req: Request, res: Response) {
  const { id } = validated<{ id: number }>(req, 'params');
  const { name } = validated<{ name: string }>(req, 'body');
  res.json(await usecases.renameRoster(id, checkedRealmId(req), name));
}

export async function remove(req: Request, res: Response) {
  const { id } = validated<{ id: number }>(req, 'params');
  await usecases.deleteRoster(id, checkedRealmId(req));
  res.status(204).end();
}

export async function reorder(req: Request, res: Response) {
  const { rosterIds } = validated<{ rosterIds: number[] }>(req, 'body');
  res.json(await usecases.reorderRosters(checkedRealmId(req), rosterIds));
}

export async function assign(req: Request, res: Response) {
  const { characterIds, rosterId } = validated<{
    characterIds: number[];
    rosterId: number | null;
  }>(req, 'body');
  res.json(await usecases.assignCharacters(checkedRealmId(req), characterIds, rosterId));
}
