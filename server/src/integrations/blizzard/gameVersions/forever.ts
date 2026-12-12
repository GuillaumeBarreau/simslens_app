/**
 * API Blizzard de WoW Forever : pas de royaume. Personnages adressés par
 * nom + nom de famille (/profile/wow/character/{nom}-{nom-de-famille}, en
 * minuscules), namespaces profile-forever-<région>. Le profil porte le ruleset
 * (id Blizzard) à la place du royaume.
 *
 * Vérifié le 2026-12-10 (docs/game-versions/forever.md, « API Blizzard ») :
 * - /profile/user/wow liste les personnages Forever du compte (nom, nom de
 *   famille, classe, niveau ; ni royaume, ni ruleset, ni guilde) ;
 * - le profil n'a ni active_spec ni niveau d'objet : la spé active se lit sur
 *   /specializations, le niveau d'objet n'est pas publié ;
 * - un personnage n'apparaît qu'à partir du niveau 10, après une déconnexion.
 */

import { apiRegionOf, blizzardNamespace, rulesetByBlizzardId } from '../../../shared/gameVersions';
import { extractThumbnailPath } from '../utils';
import { getWithAppToken, getWithUserToken, inBatches } from './http';
import type { AccountCharacter, BlizzardVersionAdapter, CharacterRef } from './types';

const VERSION = 'forever';

interface NameId {
  id?: number;
  name?: string;
}

interface ForeverAccountCharacter {
  name: string;
  surname: string;
  level?: number;
  playable_class: NameId;
  playable_race?: NameId;
  faction?: { type?: string; name?: string };
  character?: { href?: string };
}

interface ForeverAccountResponse {
  wow_accounts?: { characters?: ForeverAccountCharacter[] }[];
}

interface ForeverProfile {
  ruleset?: NameId | null;
  guild?: { name: string; slug?: string } | null;
}

interface ForeverGuild {
  name?: string;
  ruleset?: NameId | null;
}

interface ForeverSpecializations {
  specialization_groups?: {
    is_active?: boolean;
    specializations?: {
      specialization?: NameId;
      specialization_name?: string;
      spent_points?: number;
    }[];
  }[];
}

interface ForeverMedia {
  assets?: { key: string; value: string }[];
}

const apiRegion = (regionCode: string | null | undefined) =>
  apiRegionOf(VERSION, regionCode) ?? 'eu';

const profileNamespace = (region: string) => blizzardNamespace(VERSION, 'profile', region);

/** Slug Blizzard d'un personnage Forever : « nom-nom-de-famille » en minuscules. */
export function foreverCharacterSlug(name: string, surname: string | null | undefined): string {
  return `${name.trim()}-${(surname ?? '').trim()}`.toLowerCase();
}

/** Slug donné par le lien du personnage, sinon reconstruit. */
function slugOf(char: ForeverAccountCharacter): string {
  const fromHref = char.character?.href?.match(/\/profile\/wow\/character\/([^/?]+)/)?.[1];
  return fromHref ? decodeURIComponent(fromHref) : foreverCharacterSlug(char.name, char.surname);
}

/** Slug Blizzard d'une guilde Forever : nom en minuscules, espaces remplacés par des tirets. */
export function foreverGuildSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}

const characterPath = (slug: string) => `/profile/wow/character/${encodeURIComponent(slug)}`;

/**
 * Spé active : l'arbre le plus investi du groupe de talents actif (double
 * spécialisation au niveau 40). Égalité ou aucun point : inconnue.
 */
export function dominantTalentTree(data: ForeverSpecializations | null): string | null {
  const groups = data?.specialization_groups ?? [];
  const group = groups.find((g) => g.is_active) ?? groups[0];
  const trees = [...(group?.specializations ?? [])].sort(
    (a, b) => (b.spent_points ?? 0) - (a.spent_points ?? 0),
  );
  const [first, second] = trees;
  if (!first || !(first.spent_points ?? 0)) return null;
  if (second && (second.spent_points ?? 0) === first.spent_points) return null;
  return first.specialization?.name ?? first.specialization_name ?? null;
}

async function readProfileWithUserToken(
  userToken: string,
  character: AccountCharacter,
): Promise<ForeverProfile | null> {
  const region = apiRegion(character.realm.region);
  try {
    return await getWithUserToken<ForeverProfile>(
      userToken,
      region,
      characterPath(String(character.slug)),
      profileNamespace(region),
    );
  } catch (error) {
    console.error(
      `Error fetching Forever profile for ${String(character.slug)}:`,
      (error as { response?: { data?: unknown } })?.response?.data ?? (error as Error).message,
    );
    return null;
  }
}

async function readOptional<T>(request: Promise<T>, what: string): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    console.warn(`[Blizzard Forever] ${what} illisible :`, (error as Error).message);
    return null;
  }
}

export const foreverAdapter: BlizzardVersionAdapter = {
  async listAccountCharacters(userToken, regionCode, withProfiles) {
    const region = apiRegion(regionCode);
    const data = await getWithUserToken<ForeverAccountResponse>(
      userToken,
      region,
      '/profile/user/wow',
      profileNamespace(region),
    );
    const characters: AccountCharacter[] = (data.wow_accounts ?? [])
      .flatMap((account) => account.characters ?? [])
      .map((char) => ({
        gameVersion: VERSION,
        name: char.name,
        surname: char.surname ?? '',
        slug: slugOf(char),
        level: char.level,
        playable_class: { id: char.playable_class?.id, name: char.playable_class?.name ?? '' },
        playable_race: char.playable_race,
        faction: char.faction,
        guild: null,
        // Le ruleset n'est pas dans la liste du compte : lu sur le profil.
        realm: { slug: '', region: regionCode.toUpperCase() },
      }));
    if (!withProfiles) return characters;

    return inBatches(characters, 6, async (char) => {
      const profile = await readProfileWithUserToken(userToken, char);
      const ruleset = rulesetByBlizzardId(VERSION, profile?.ruleset?.id);
      return {
        ...char,
        guild: profile?.guild ?? null,
        realm: ruleset
          ? { slug: ruleset.slug, name: ruleset.name, region: char.realm.region }
          : char.realm,
      };
    });
  },

  async findGuildName(userToken, character) {
    if (character.guild?.name) return character.guild.name;
    return (await readProfileWithUserToken(userToken, character))?.guild?.name ?? null;
  },

  async fetchCharacterSnapshot(character: CharacterRef) {
    const region = apiRegion(character.region);
    const path = characterPath(foreverCharacterSlug(character.name, character.surname));
    // Le profil d'abord : un 404 (personnage renommé, supprimé…) remonte à l'appelant.
    await getWithAppToken<ForeverProfile>(region, path, profileNamespace(region));
    const [media, specializations] = await Promise.all([
      readOptional(
        getWithAppToken<ForeverMedia>(region, `${path}/character-media`, profileNamespace(region)),
        `Vignette de ${character.name}`,
      ),
      readOptional(
        getWithAppToken<ForeverSpecializations>(
          region,
          `${path}/specializations`,
          profileNamespace(region),
        ),
        `Spécialisations de ${character.name}`,
      ),
    ]);
    const avatar = media?.assets?.find((asset) => asset.key === 'avatar')?.value;
    return {
      ilvl: null,
      thumbnail: avatar ? extractThumbnailPath(avatar) : null,
      activeSpec: dominantTalentTree(specializations),
      mythicPlus: null,
    };
  },

  async findGuild(regionCode, name) {
    const region = apiRegion(regionCode);
    try {
      const guild = await getWithAppToken<ForeverGuild>(
        region,
        `/data/wow/guild/${encodeURIComponent(foreverGuildSlug(name))}`,
        profileNamespace(region),
      );
      return {
        name: guild.name ?? name.trim(),
        rulesetSlug: rulesetByBlizzardId(VERSION, guild.ruleset?.id)?.slug ?? null,
      };
    } catch (error) {
      // 404 : la guilde n'existe pas. Toute autre erreur remonte à l'appelant.
      if ((error as { response?: { status?: number } })?.response?.status === 404) return null;
      throw error;
    }
  },

  async fetchActiveSpec(character: CharacterRef) {
    const region = apiRegion(character.region);
    const path = characterPath(foreverCharacterSlug(character.name, character.surname));
    return dominantTalentTree(
      await getWithAppToken<ForeverSpecializations>(
        region,
        `${path}/specializations`,
        profileNamespace(region),
      ),
    );
  },
};
