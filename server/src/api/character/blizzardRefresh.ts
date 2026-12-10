/**
 * Met à jour la fiche d'un personnage d'après l'API Blizzard de sa version.
 *
 * Point de passage unique de la liaison Battle.net, de l'ajout au roster et
 * des synchronisations (à la demande et planifiée) : l'adaptateur de la
 * version lit l'API (integrations/blizzard/gameVersions), ce module écrit.
 * Seul ce que l'API donne est écrit : WoW Forever ne publie pas de niveau
 * d'objet, celui du personnage est alors conservé.
 */

import {
  blizzardAdapterOf,
  type CharacterSnapshot,
} from '../../integrations/blizzard/gameVersions';
import { fillSpecializationFromBlizzard, isSpecializationEmpty } from './blizzardSpecialization';
import characterRepository from './character.repository';

export interface RefreshableCharacter {
  id: number;
  gameVersion?: string | null;
  name: string;
  surname?: string | null;
  realm: string;
  region?: string | null;
  class?: string | null;
  spec?: string | null;
  specializationId?: number | null;
}

export interface RefreshOptions {
  /**
   * Écrit aussi le nombre de clés de la semaine. La synchronisation planifiée
   * le laisse à syncAllCharacterKeyRuns, qui le cumule sur plusieurs relevés.
   */
  withKeyCount?: boolean;
}

/** Champs de la fiche tirés d'un relevé Blizzard. */
export function snapshotFields(
  snapshot: CharacterSnapshot,
  options: RefreshOptions = {},
): Record<string, unknown> {
  const fields: Record<string, unknown> = { lastModified: new Date() };
  if (snapshot.ilvl !== null) fields.ilvl = snapshot.ilvl;
  if (snapshot.thumbnail?.trim()) fields.thumbnail = snapshot.thumbnail;
  if (snapshot.mythicPlus) {
    fields.score = snapshot.mythicPlus.score;
    fields.ManaforgeBuff = String(snapshot.mythicPlus.ManaforgeBuff || 0);
    if (options.withKeyCount) {
      fields.currentPeriodKeyCount = snapshot.mythicPlus.currentPeriodKeyCount;
    }
  }
  return fields;
}

/** Un personnage introuvable chez Blizzard (renommé, transféré, supprimé…). */
export function isBlizzardNotFound(error: unknown): boolean {
  return (error as { response?: { status?: number } })?.response?.status === 404;
}

/**
 * Relit le personnage chez Blizzard et met sa fiche à jour, spé comprise si
 * elle est vide (SIMS-208 : une spé choisie à la main n'est jamais écrasée).
 * @returns false si Blizzard ne connaît pas le personnage (rien n'est écrit)
 * @throws toute autre erreur de l'API
 */
export async function refreshCharacterFromBlizzard(
  character: RefreshableCharacter,
  options: RefreshOptions = {},
): Promise<boolean> {
  let snapshot: CharacterSnapshot;
  try {
    snapshot = await blizzardAdapterOf(character.gameVersion).fetchCharacterSnapshot(character);
  } catch (error) {
    if (isBlizzardNotFound(error)) return false;
    throw error;
  }

  await characterRepository.updateCharacterById(character.id, snapshotFields(snapshot, options));
  if (isSpecializationEmpty(character)) {
    await fillSpecializationFromBlizzard(
      character.id,
      character.class,
      snapshot.activeSpec,
      character.gameVersion ?? undefined,
    );
  }
  return true;
}
