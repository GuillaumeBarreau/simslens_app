import type { WowRegion } from './common.types';

/**
 * Personnage du compte Battle.net dans une version du jeu
 * (GET /1/blizzard/characters), avec son état côté SimsLens.
 */
export interface BlizzardCharacter {
  name: string;
  /** Nom de famille (versions sans royaume : WoW Forever). */
  surname?: string | null;
  level: number;
  /** Royaume (Retail) ou ruleset (version sans royaume). */
  realm: { slug: string; name?: string; region: WowRegion | string };
  playable_class: { id?: number; name: string };
  /** Guilde Battle.net du personnage. */
  guild?: { name: string } | null;
  /** Guilde enregistrée (personnage lié) ; sinon absente. */
  guildName?: string | null;
  /** Lié au compte de l'utilisateur dans cette version. */
  isLinked: boolean;
  /** Connu de SimsLens (fiche existante). */
  existsInDb: boolean;
  /** Guilde SimsLens de la région et de la version portant le nom de sa guilde. */
  matchRealm: string | null;
  id?: number;
  status?: string;
}

/**
 * A guild member as returned by the Blizzard guild roster API.
 * The Blizzard API returns a numeric `classId`, not a class name string.
 */
export interface BlizzardGuildMember {
  name: string;
  /** Nom de famille (WoW Forever). */
  surname?: string;
  realm: string;
  /** Blizzard numeric class ID (1 = Warrior, 2 = Paladin, etc.) */
  classId: number;
  /** Class name as string (may be present after server-side mapping) */
  class?: string;
  level: number;
  /** Guild rank (0 = guild master) */
  rank: number;
  region?: WowRegion | string;
}

export interface BlizzardImportPayload {
  members: BlizzardGuildMember[];
  region?: string;
  realmId?: number;
}

export interface GuildValidatePayload {
  realm: string;
  guild: string;
  region?: string;
}

export interface BlizzardImportResult {
  imported: number;
  skipped: number;
  failed: number;
  errors?: string[];
  /** Array of all processed member records (length = total processed) */
  details: unknown[];
}
