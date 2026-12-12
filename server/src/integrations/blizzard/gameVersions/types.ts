/**
 * Contrat commun des adaptateurs de l'API Blizzard, un par version du jeu.
 *
 * Chaque version adresse ses personnages à sa façon (Retail : royaume + nom ;
 * WoW Forever : nom + nom de famille, sans royaume) et ne renvoie pas les
 * mêmes champs. Le reste du code ne connaît que ce contrat : il demande
 * l'adaptateur de la version (index.ts) et n'en teste jamais l'identifiant.
 */

import type { GameVersionId } from '../../../shared/gameVersions';

/** Personnage connu en base, tel qu'il faut le retrouver chez Blizzard. */
export interface CharacterRef {
  name: string;
  /** Nom de famille (versions sans royaume) ; '' ou null ailleurs. */
  surname?: string | null;
  /** Royaume (Retail) ou ruleset (Forever), tel que stocké dans characters.realm. */
  realm: string;
  /** Code de région stocké (EU, US, NA…). */
  region?: string | null;
}

/**
 * Personnage du compte Battle.net, même forme pour toutes les versions (celle
 * que le front affiche sur l'écran de synchronisation).
 */
export interface AccountCharacter {
  gameVersion: GameVersionId;
  name: string;
  /** Nom de famille ('' en Retail). */
  surname: string;
  /** Retail : le royaume ; Forever : le ruleset du personnage (slug du registre). */
  realm: { slug: string; name?: string; region: string };
  level?: number;
  playable_class: { id?: number; name: string };
  guild: { name: string; slug?: string } | null;
  average_item_level?: number;
  equipped_item_level?: number;
  [key: string]: unknown;
}

/** Ce que l'API dit d'un personnage, pour mettre à jour sa fiche. */
export interface CharacterSnapshot {
  /** Niveau d'objet équipé ; null quand l'API de la version ne le donne pas. */
  ilvl: number | null;
  /** Chemin de l'avatar (render.worldofwarcraft.com/<préfixe><région>/character/<chemin>). */
  thumbnail: string | null;
  /** Nom anglais de la spé active (locale en_GB / en_US) ; null si inconnue. */
  activeSpec: string | null;
  /** Mythique+ et renommée, pour les versions qui les ont. */
  mythicPlus: { currentPeriodKeyCount: number; score: number; ManaforgeBuff: number } | null;
}

/** Guilde telle que Blizzard la connaît. */
export interface GuildRecord {
  /** Nom exact (casse et espaces) : c'est lui que portent les profils des personnages. */
  name: string;
  /** Ruleset de la guilde (slug du registre) ; null s'il est absent ou inconnu du registre. */
  rulesetSlug: string | null;
}

export interface BlizzardVersionAdapter {
  /**
   * Personnages du compte de l'utilisateur dans cette version.
   * @param withProfiles lit aussi le profil de chacun (guilde, ruleset…)
   */
  listAccountCharacters(
    userToken: string,
    regionCode: string,
    withProfiles: boolean,
  ): Promise<AccountCharacter[]>;
  /** Guilde actuelle d'un personnage du compte (profil lu avec le jeton de l'utilisateur). */
  findGuildName(userToken: string, character: AccountCharacter): Promise<string | null>;
  /**
   * Fiche à jour d'un personnage. Rejette l'erreur axios (404 : personnage
   * introuvable) pour que l'appelant décide.
   */
  fetchCharacterSnapshot(character: CharacterRef): Promise<CharacterSnapshot>;
  /** Spé active seule (appel léger), null si l'API ne la donne pas. */
  fetchActiveSpec(character: CharacterRef): Promise<string | null>;
  /**
   * Guilde d'une version sans royaume, cherchée par son nom ; null si Blizzard
   * ne la connaît pas. Absente des versions qui vérifient la guilde autrement
   * (Retail : royaume + nom, avec le jeton du joueur).
   */
  findGuild?(regionCode: string, name: string): Promise<GuildRecord | null>;
}
