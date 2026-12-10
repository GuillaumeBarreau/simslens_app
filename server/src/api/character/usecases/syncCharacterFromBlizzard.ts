/**
 * Remplit la spé du personnage si elle est vide (SIMS-208) et, pour les
 * versions à paliers d'amélioration, met à jour son dernier relevé
 * d'équipement (niveaux d'objet, paliers) depuis l'API Blizzard.
 */

import { prisma } from '../../../data';
import { blizzardAdapterOf } from '../../../integrations/blizzard/gameVersions';
import { syncUpgradesFromBlizzard } from '../../../services/blizzardSync.service';
import { supportsFeature } from '../../../shared/gameVersions';
import { fillSpecializationFromBlizzard, isSpecializationEmpty } from '../blizzardSpecialization';
import { findCharacterInRealm } from '../character.access';
import { FeatureUnavailableError } from '../character.errors';

/**
 * Spé active lue chez Blizzard par l'adaptateur de la version (nom anglais),
 * posée seulement si celle du personnage est vide. Un échec est journalisé sans
 * faire échouer la synchronisation.
 */
async function fillEmptySpecialization(character: {
  id: number;
  gameVersion?: string | null;
  name: string;
  surname?: string | null;
  realm: string;
  region?: string | null;
  class?: string | null;
  spec?: string | null;
  specializationId?: number | null;
}): Promise<void> {
  if (!isSpecializationEmpty(character)) return;
  try {
    const activeSpec = await blizzardAdapterOf(character.gameVersion).fetchActiveSpec(character);
    await fillSpecializationFromBlizzard(
      character.id,
      character.class,
      activeSpec,
      character.gameVersion ?? undefined,
    );
  } catch (err) {
    console.warn(
      `[Blizzard spec] Profil de ${character.name} (${character.realm}) illisible :`,
      (err as Error).message,
    );
  }
}

/**
 * @param realmId royaume vérifié par checkPermission
 * @throws {CharacterNotFoundError} si le personnage n'est pas dans ce royaume
 * @throws {FeatureUnavailableError} version sans synchronisation Blizzard
 */
export async function syncCharacterFromBlizzard(characterId: number, realmId: number) {
  const character = await findCharacterInRealm(characterId, realmId);
  if (!supportsFeature(character, 'blizzardCharacterSync')) {
    throw new FeatureUnavailableError('blizzardCharacterSync', character.gameVersion);
  }

  await fillEmptySpecialization(character);
  const result = supportsFeature(character, 'upgradeTracks')
    ? await syncUpgradesFromBlizzard(prisma, characterId)
    : null;

  return {
    message: `Synchronisation réussie pour ${character.name}`,
    character: {
      id: character.id,
      name: character.name,
      realm: character.realm,
      region: character.region,
    },
    result,
  };
}
