/**
 * API Blizzard de Retail : personnages adressés par royaume + nom
 * (/profile/wow/character/{royaume}/{nom}, namespace profile-<région>).
 * Comportement historique de la synchronisation, inchangé.
 */

import { apiRegionOf, blizzardNamespace } from '../../../shared/gameVersions';
import { getCharacterEnrichedData, getCharacterProfile } from '../api';
import { getWithUserToken, inBatches } from './http';
import type { AccountCharacter, BlizzardVersionAdapter, CharacterRef } from './types';

const VERSION = 'retail';

interface RetailAccountCharacter {
  name: string;
  realm: { slug: string; name?: string };
  playable_class: { id?: number; name: string };
  level?: number;
  guild?: { name: string } | null;
  [key: string]: unknown;
}

interface RetailAccountResponse {
  wow_accounts?: { characters?: RetailAccountCharacter[] }[];
}

interface RetailProfile {
  guild?: { name: string } | null;
  average_item_level?: number;
  equipped_item_level?: number;
  active_spec?: { name?: string };
}

const apiRegion = (regionCode: string | null | undefined) =>
  apiRegionOf(VERSION, regionCode) ?? 'eu';

const characterPath = (realmSlug: string, name: string) =>
  `/profile/wow/character/${realmSlug.trim().toLowerCase().replace(/\s+/g, '-')}/${name.trim().toLowerCase()}`;

/** Profil lu avec le jeton de l'utilisateur ; null si illisible (personnage trop récent…). */
async function readProfile(
  userToken: string,
  character: AccountCharacter,
): Promise<RetailProfile | null> {
  const region = apiRegion(character.realm.region);
  try {
    return await getWithUserToken<RetailProfile>(
      userToken,
      region,
      characterPath(character.realm.slug, character.name),
      blizzardNamespace(VERSION, 'profile', region),
    );
  } catch (error) {
    console.error(
      `Error fetching profile for ${character.name}-${character.realm.slug}:`,
      (error as { response?: { data?: unknown } })?.response?.data ?? (error as Error).message,
    );
    return null;
  }
}

export const retailAdapter: BlizzardVersionAdapter = {
  async listAccountCharacters(userToken, regionCode, withProfiles) {
    const region = apiRegion(regionCode);
    const data = await getWithUserToken<RetailAccountResponse>(
      userToken,
      region,
      '/profile/user/wow',
      blizzardNamespace(VERSION, 'profile', region),
    );
    const characters: AccountCharacter[] = (data.wow_accounts ?? [])
      .flatMap((account) => account.characters ?? [])
      .map((char) => ({
        ...char,
        gameVersion: VERSION,
        surname: '',
        guild: char.guild ?? null,
        realm: { ...char.realm, region: regionCode.toUpperCase() },
      }));
    if (!withProfiles) return characters;

    return inBatches(characters, 6, async (char) => {
      const profile = await readProfile(userToken, char);
      if (!profile) return char;
      return {
        ...char,
        guild: profile.guild ?? null,
        average_item_level: profile.average_item_level,
        equipped_item_level: profile.equipped_item_level,
      };
    });
  },

  async findGuildName(userToken, character) {
    if (character.guild?.name) return character.guild.name;
    return (await readProfile(userToken, character))?.guild?.name ?? null;
  },

  async fetchCharacterSnapshot(character: CharacterRef) {
    const details = await getCharacterEnrichedData(
      apiRegion(character.region),
      character.realm,
      character.name,
    );
    return {
      ilvl: details.ilvl || 0,
      thumbnail: details.thumbnail || null,
      activeSpec: details.active_spec ?? null,
      mythicPlus: {
        currentPeriodKeyCount: details.currentPeriodKeyCount || 0,
        score: details.score || 0,
        ManaforgeBuff: details.ManaforgeBuff || 0,
      },
    };
  },

  async fetchActiveSpec(character: CharacterRef) {
    const profile = (await getCharacterProfile(
      apiRegion(character.region),
      character.realm,
      character.name,
    )) as RetailProfile | null;
    return profile?.active_spec?.name ?? null;
  },
};
