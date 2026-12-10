/**
 * Régions et leurs serveurs, en deux lectures plutôt qu'une jointure :
 * le regroupement se fait en mémoire.
 *
 * Par version du jeu : Retail sert ses royaumes dans toutes les régions de la
 * base (comportement historique) ; WoW Forever ses rulesets, dans ses seules
 * régions (registre des versions).
 */

import {
  DEFAULT_GAME_VERSION,
  type GameVersionId,
  getGameVersion,
} from '../../../shared/gameVersions';
import regionRepo from '../region.repository';
import type { RegionWithServers, ServerSummary } from '../region.types';

export async function listRegionsWithServers(
  gameVersion: GameVersionId = DEFAULT_GAME_VERSION,
): Promise<RegionWithServers[]> {
  const [allRegions, servers] = await Promise.all([
    regionRepo.getAllRegions(),
    regionRepo.getAllServers(gameVersion),
  ]);
  const versionRegions = getGameVersion(gameVersion).regions.map((r) => r.code);
  const regions =
    gameVersion === DEFAULT_GAME_VERSION
      ? allRegions
      : allRegions.filter((r) => versionRegions.includes(r.name));

  const serversByRegion = new Map<string, ServerSummary[]>();
  for (const server of servers) {
    const bucket = serversByRegion.get(server.region) ?? [];
    bucket.push({
      id: server.id,
      name: server.name,
      slug: server.slug,
      locale: server.locale,
    });
    serversByRegion.set(server.region, bucket);
  }

  return regions.map((region) => ({
    ...region,
    servers: serversByRegion.get(region.name) ?? [],
  }));
}
