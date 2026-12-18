import { CharacterOutsideRealmError } from '../guild_roster.errors';
import repo from '../guild_roster.repository';
import type { AssignCharactersResult } from '../guild_roster.types';
import { loadRosterInRealm } from './manageRosters';

/**
 * Place des personnages de la guilde dans un roster, ou les en retire
 * (`rosterId: null`). Un personnage n'a qu'un roster : l'assigner le déplace.
 *
 * @throws {GuildRosterNotFoundError} roster d'une autre guilde
 * @throws {CharacterOutsideRealmError} un personnage n'est pas dans la guilde :
 *   rien n'est écrit
 */
export async function assignCharacters(
  realmId: number,
  characterIds: number[],
  rosterId: number | null,
): Promise<AssignCharactersResult> {
  if (rosterId !== null) await loadRosterInRealm(rosterId, realmId);

  const inRealm = new Set(await repo.findCharacterIdsInRealm(realmId, characterIds));
  const outside = characterIds.filter((id) => !inRealm.has(id));
  if (outside.length > 0) throw new CharacterOutsideRealmError(outside);

  const assigned = await repo.assignCharacters(realmId, characterIds, rosterId);
  return { assigned };
}
