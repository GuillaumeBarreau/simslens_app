import type { Request, Response } from 'express';
import createError from 'http-errors';

import { supportsFeature } from '../../shared/gameVersions';
import { validated } from '../../shared/middleware/validated';
import realmRepo from '../realm/realm.repository';
import importService from './item_import.service';
import { importGameVersion } from './lootImportVersion';

/**
 * Le module suit encore le pattern historique : le controller délègue à
 * item_import.service (docs/api/architecture.md). Le royaume lu ici est celui
 * que checkPermission a vérifié : il doit concorder avec toute autre source.
 */

type UploadBody = {
  filename?: string;
  rows: Record<string, unknown>[];
  realmId: number;
  extension?: string;
  season?: string;
  instanceId?: number;
};

type BulkLootsQuery = {
  all: boolean;
  characterIds?: number[];
  realmId: number;
};

/**
 * Royaume vérifié par checkPermission(IMPORT_SIMC) ; l'import est toujours tracé.
 */
export async function upload(req: Request, res: Response) {
  const { filename, rows, realmId, extension, season, instanceId } = validated<UploadBody>(
    req,
    'body',
  );
  // Version du jeu de la guilde : elle décide de la conversion des ids d'objets
  // de RCLootCouncil et de la reconnaissance des joueurs (SIMS-161,
  // lootImportVersion.ts). Une version sans import du butin le refuse.
  const realm = await realmRepo.getRealmById(realmId);
  if (realm && !supportsFeature(realm, 'lootImport')) {
    throw createError(400, 'feature_unavailable');
  }
  // Le bot n'a pas d'utilisateur : l'import est alors fait sans journal d'activité.
  const actorInfo = { userId: req.user?.id ?? null, realmId };

  res.json(
    await importService.processImport({
      filename,
      rows,
      realmId,
      extension,
      season,
      instanceId,
      gameVersion: importGameVersion(realm),
      actorInfo,
    }),
  );
}

/**
 * Royaume vérifié par checkPermission(VIEW_LOOT_HISTORY).
 */
export async function getLootsBulk(req: Request, res: Response) {
  const { all, characterIds, realmId } = validated<BulkLootsQuery>(req, 'query');
  res.json(
    await importService.getLootsGroupedByCharacter({
      characterIds: all ? null : (characterIds ?? null),
      realmId,
    }),
  );
}
