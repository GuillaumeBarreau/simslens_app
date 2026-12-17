/**
 * Identité d'un personnage selon sa version du jeu : royaume + nom (Retail),
 * ou nom + nom de famille dans le ruleset et la région de sa guilde (version
 * sans royaume, WoW Forever). Seul endroit qui choisit entre les deux.
 */

import { type GameVersionId, isRealmless } from '../../shared/gameVersions';
import characterRepository from './character.repository';

export interface CharacterIdentity {
  name: string;
  surname?: string | null;
  /** Royaume (Retail) ou ruleset (version sans royaume). */
  realm: string;
  region: string;
}

/** Personnage connu en base : id, guilde et archivage. */
export interface KnownCharacter {
  id: number;
  realmId: number | null;
  /** 1 si retiré du roster ; absent ou 0 sinon. */
  archived?: number | null;
}

/** Personnage connu en base, null sinon. */
export async function findCharacterByIdentity(
  gameVersion: GameVersionId,
  identity: CharacterIdentity,
): Promise<KnownCharacter | null> {
  if (isRealmless(gameVersion)) {
    return characterRepository.findCharacterIdByIdentity({
      gameVersion,
      name: identity.name,
      surname: identity.surname ?? '',
      realm: identity.realm,
      region: identity.region,
    });
  }
  return characterRepository.findCharacterIdByNameAndRealm(
    identity.name,
    identity.realm,
    gameVersion,
  );
}

/** Slug de royaume comparable : minuscules, espaces en tirets, sans apostrophe. */
function toSlug(value: string | null | undefined): string {
  return value ? value.trim().toLowerCase().replace(/\s+/g, '-').replace(/'/g, '') : '';
}

const same = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** Deux fiches désignent-elles le même personnage de cette version ? */
export function isSameCharacter(
  gameVersion: GameVersionId,
  a: { name: string; surname?: string | null; realm: string },
  b: { name: string; surname?: string | null; realm: string },
): boolean {
  if (!same(a.name, b.name)) return false;
  return isRealmless(gameVersion)
    ? same(a.surname, b.surname)
    : toSlug(a.realm) === toSlug(b.realm);
}
