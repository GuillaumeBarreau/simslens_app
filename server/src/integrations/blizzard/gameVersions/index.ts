/**
 * Adaptateur de l'API Blizzard de chaque version du jeu.
 *
 * Le type Record impose un adaptateur à toute version du registre : ajouter
 * une version sans le sien ne compile pas.
 */

import { type GameVersionId, resolveGameVersion } from '../../../shared/gameVersions';
import { foreverAdapter } from './forever';
import { retailAdapter } from './retail';
import type { BlizzardVersionAdapter } from './types';

export type * from './types';

const ADAPTERS: Record<GameVersionId, BlizzardVersionAdapter> = {
  retail: retailAdapter,
  forever: foreverAdapter,
};

/** Adaptateur de la version (une version absente ou inconnue : Retail). */
export function blizzardAdapterOf(gameVersion: string | null | undefined): BlizzardVersionAdapter {
  return ADAPTERS[resolveGameVersion(gameVersion)];
}
