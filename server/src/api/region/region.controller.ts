import type { Request, Response } from 'express';

import type { GameVersionId } from '../../shared/gameVersions';
import { validated } from '../../shared/middleware/validated';
import * as usecases from './usecases';

export async function list(req: Request, res: Response) {
  const { gameVersion } = validated<{ gameVersion: GameVersionId }>(req, 'query');
  res.json(await usecases.listRegionsWithServers(gameVersion));
}
