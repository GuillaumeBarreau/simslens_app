import { blizzardAdapterOf } from '../../../integrations/blizzard/gameVersions';
import {
  type GameVersionId,
  hasFeature,
  isRealmless,
  resolveGameVersion,
  selectableRegionsOf,
} from '../../../shared/gameVersions';
import { FeatureUnavailableError } from '../../character/character.errors';
import characterRepo from '../../character/character.repository';
import { findCharacterByIdentity, isSameCharacter } from '../../character/characterIdentity';
import realmRepo from '../../realm/realm.repository';
import type { BnetSession } from '../blizzard.types';

export interface ListMyCharactersInput {
  gameVersion?: string;
  /** Code de région (EU, US, NA…) ; la première région de la version par défaut. */
  region?: string;
}

interface LinkedCharacter {
  name: string;
  surname?: string | null;
  realm: string;
  gameVersion?: string | null;
  /** Guilde du personnage dans SimsLens. */
  guildName?: string | null;
}

const sameText = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Personnages du compte Battle.net dans une version du jeu, enrichis de leur
 * état côté SimsLens : liés à l'utilisateur, connus en base, et guilde
 * enregistrée correspondante dans cette version.
 * @throws {FeatureUnavailableError} version sans personnages Battle.net
 */
export async function listMyCharacters(session: BnetSession, input: ListMyCharactersInput = {}) {
  const gameVersion: GameVersionId = resolveGameVersion(input.gameVersion);
  if (!hasFeature(gameVersion, 'blizzardCharacterSync')) {
    throw new FeatureUnavailableError('blizzardCharacterSync', gameVersion);
  }
  const region = (input.region || selectableRegionsOf(gameVersion)[0]).toUpperCase();

  const bnetCharacters = await blizzardAdapterOf(gameVersion).listAccountCharacters(
    session.token,
    region,
    true,
  );
  const linkedCharacters: LinkedCharacter[] = (
    (await characterRepo.listCharactersByUserId(session.userId)) as LinkedCharacter[]
  ).filter((lc) => resolveGameVersion(lc.gameVersion) === gameVersion);

  return Promise.all(
    bnetCharacters.map(async (char) => {
      const identity = { name: char.name, surname: char.surname, realm: char.realm.slug };
      // Avec royaumes, un personnage lié se reconnaît aussi à son nom et à sa
      // guilde : sa fiche peut porter le royaume de la guilde (royaumes
      // connectés). Sans royaume, le nom de famille suffit à l'identifier.
      const dbMatch =
        linkedCharacters.find((lc) => isSameCharacter(gameVersion, lc, identity)) ??
        (isRealmless(gameVersion)
          ? undefined
          : linkedCharacters.find(
              (lc) => sameText(lc.name, char.name) && sameText(lc.guildName, char.guild?.name),
            ));
      const dbChar = await findCharacterByIdentity(gameVersion, { ...identity, region });

      let matchRealm: string | null = null;
      if (char.guild?.name) {
        const realm = await realmRepo.findRealmByNameAndRegion(
          char.guild.name,
          region,
          gameVersion,
        );
        if (realm) matchRealm = realm.guildName;
      }

      return {
        ...char,
        ...(dbMatch ?? {}),
        isLinked: !!dbMatch,
        existsInDb: !!dbChar,
        dbId: dbChar,
        matchRealm,
        realm: char.realm, // l'objet royaume Battle.net, pas la colonne de la base
      };
    }),
  );
}
