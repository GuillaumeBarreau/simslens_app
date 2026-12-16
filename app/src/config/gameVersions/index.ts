/**
 * Versions de World of Warcraft prises en charge, côté front.
 *
 * Le front n'en garde aucune copie : la configuration de chaque version
 * (portées, régions, rulesets, emplacements, classes et maîtrises,
 * fonctionnalités…) vient du serveur, GET /1/game-versions, chargée au
 * démarrage par <GameVersionsGate> (registerGameVersions). Les écrans
 * interrogent ce registre au lieu de tester `=== 'forever'`.
 * Voir docs/game-versions/README.md.
 */

import { CURRENT_SEASON, WOW_EXTENSION } from '../seasonConfig';

/** Identifiant de version servi par l'API ('retail', 'forever'…). */
export type GameVersionId = string;

export const DEFAULT_GAME_VERSION: GameVersionId = 'retail';

export interface GameVersionFeatures {
  /** Sims Raidbots / QE (Droptimizer), écrans de gains et d'import. */
  droptimizer: boolean;
  /** Mythique+, clés, donjons. */
  mythicPlus: boolean;
  talents: boolean;
  enchantChecks: boolean;
  /** Personnages du compte Battle.net : liste, liaison, mise à jour. */
  blizzardCharacterSync: boolean;
  /** Liaison d'un personnage par code d'invitation, sans Battle.net. */
  inviteCharacterClaim: boolean;
  /** Création de guilde vérifiée par l'API Blizzard. */
  guildValidation: boolean;
  /** Paliers d'amélioration (Myth/Hero/…) des niveaux d'objet. */
  upgradeTracks: boolean;
  /** Import du butin RCLootCouncil (CSV ou compagnon). */
  lootImport: boolean;
  /** Lecture et import du roster de guilde Blizzard. */
  guildRoster: boolean;
  /** Wishlist ouverte à l'équipement hors raid, rangé par source (raid, artisanat, JcJ…). */
  gearSources: boolean;
}

type GameVersionFeature = keyof GameVersionFeatures;

export interface GameVersionRuleset {
  slug: string;
  name: string;
  upcoming: boolean;
}

/**
 * Classe jouable d'une version et ce qu'elle peut porter (sous-classes
 * d'objet Blizzard : armes, classe 2 ; armures, classe 4).
 */
export interface GameVersionClass {
  id: number;
  /** Nom normalisé, comme characters.class (ex. death_knight). */
  key: string;
  armor: number[];
  weapons: number[];
  dualWield: boolean;
}

export interface GameVersionDefinition {
  id: GameVersionId;
  label: string;
  /** Portées servies dans les URL (/:guild/:extension/:season), dans l'ordre d'affichage. */
  scopes: { extension: string; seasons: string[] }[];
  continuousProgression: boolean;
  /** Portée par défaut (extension, saison) ; null : celle de la configuration. */
  defaultScope: { extension: string; season: string } | null;
  /** Codes de région proposés à la création d'une guilde. */
  regions: string[];
  /** Version sans royaume : un méga-royaume par ruleset et par région. */
  rulesets: GameVersionRuleset[] | null;
  difficulties: string[];
  /** Décalage des ids internes d'objets (items.id) sur les ids Blizzard. */
  itemKeyOffset: number;
  /** wowhead.com/<segment>/item=… ; '' pour Retail. */
  wowheadSegment: string;
  /** render.worldofwarcraft.com/<préfixe><région>/character/… */
  renderRegionPrefix: string;
  /** Emplacements de la wishlist. */
  slots: string[];
  /** Emplacements d'arme en plus de ceux de Retail (Forever : à distance). */
  extraWeaponSlots: string[];
  classes: GameVersionClass[];
  features: GameVersionFeatures;
}

let registry: GameVersionDefinition[] | null = null;

/** Enregistre la configuration reçue du serveur (démarrage, tests). */
export function registerGameVersions(versions: GameVersionDefinition[]): void {
  if (!versions.some((v) => v.id === DEFAULT_GAME_VERSION)) {
    throw new Error(`Configuration des versions sans « ${DEFAULT_GAME_VERSION} »`);
  }
  registry = versions;
}

export function areGameVersionsRegistered(): boolean {
  return registry !== null;
}

function versions(): GameVersionDefinition[] {
  if (!registry) {
    throw new Error('Versions du jeu non chargées : <GameVersionsGate> doit envelopper l’app');
  }
  return registry;
}

/** Toutes les versions, dans l'ordre du serveur (Retail d'abord). */
export function listGameVersions(): GameVersionDefinition[] {
  return versions();
}

export function isGameVersion(value: unknown): value is GameVersionId {
  return typeof value === 'string' && versions().some((v) => v.id === value);
}

/** Définition d'une version ; Retail pour une valeur inconnue. */
export function getGameVersion(id: GameVersionId): GameVersionDefinition {
  const all = versions();
  return all.find((v) => v.id === id) ?? all.find((v) => v.id === DEFAULT_GAME_VERSION)!;
}

export function hasFeature(gameVersion: GameVersionId, feature: GameVersionFeature): boolean {
  return getGameVersion(gameVersion).features[feature];
}

/**
 * La version propose-t-elle plusieurs difficultés ? Sinon (WoW Forever : une
 * seule), l'interface n'affiche ni choix ni libellé de difficulté.
 */
export function hasDifficultyChoice(gameVersion: GameVersionId): boolean {
  return getGameVersion(gameVersion).difficulties.length > 1;
}

/** Extensions d'URL d'une version, dans l'ordre d'affichage. */
export function extensionsOf(gameVersion: GameVersionId): string[] {
  return getGameVersion(gameVersion).scopes.map((s) => s.extension);
}

/** Toutes les extensions servies dans les URL, toutes versions confondues. */
export function validExtensions(): string[] {
  return versions().flatMap((v) => v.scopes.map((s) => s.extension));
}

/** Saisons d'une extension, la plus récente d'abord ([] si inconnue). */
export function seasonsOfExtension(extension: string): string[] {
  for (const version of versions()) {
    const scope = version.scopes.find((s) => s.extension === extension);
    if (scope) return scope.seasons;
  }
  return [];
}

/** Première saison d'une extension, sinon la saison courante de la configuration. */
export function defaultSeasonOf(extension: string): string {
  return seasonsOfExtension(extension)[0] ?? CURRENT_SEASON;
}

/** Version d'une extension d'URL ('Forever' → forever ; inconnue → retail). */
export function gameVersionOfExtension(extension: string | null | undefined): GameVersionId {
  if (!extension) return DEFAULT_GAME_VERSION;
  const match = versions().find((v) => v.scopes.some((s) => s.extension === extension));
  return match?.id ?? DEFAULT_GAME_VERSION;
}

/** Extension d'accueil d'une version (Retail : celle de la configuration). */
export function homeExtensionOf(gameVersion: GameVersionId): string {
  return getGameVersion(gameVersion).defaultScope?.extension ?? WOW_EXTENSION;
}

/** Version sans royaume : rulesets à la place des royaumes, nom de famille. */
export function isRealmless(gameVersion: GameVersionId): boolean {
  return getGameVersion(gameVersion).rulesets !== null;
}

/** Classes jouables d'une version. */
export function classesOf(gameVersion: GameVersionId): GameVersionClass[] {
  return getGameVersion(gameVersion).classes;
}

/** Classe d'une version par id Blizzard ou nom normalisé ; null si elle n'y existe pas. */
export function classOf(
  gameVersion: GameVersionId,
  idOrKey: number | string | null | undefined,
): GameVersionClass | null {
  if (idOrKey == null) return null;
  return (
    classesOf(gameVersion).find((c) =>
      typeof idOrKey === 'number' ? c.id === idOrKey : c.key === idOrKey,
    ) ?? null
  );
}

/**
 * Version et id Blizzard d'un id interne d'objet. Les versions autres que
 * Retail ont une plage réservée (WoW Forever : 1 000 000 000 + id Blizzard),
 * car les ids Blizzard de deux versions se recouvrent.
 */
export function decodeItemId(internalId: number): {
  gameVersion: GameVersionId;
  blizzardId: number;
} {
  const owner = versions()
    .filter((v) => v.itemKeyOffset > 0)
    .sort((a, b) => b.itemKeyOffset - a.itemKeyOffset)
    .find((v) => internalId >= v.itemKeyOffset);
  if (!owner) return { gameVersion: DEFAULT_GAME_VERSION, blizzardId: internalId };
  return { gameVersion: owner.id, blizzardId: internalId - owner.itemKeyOffset };
}

/**
 * URL d'un rendu Blizzard du personnage à partir de sa vignette
 * (characters.thumbnail, « avatar ») : chemin relatif (`hyjal/96/123-avatar.jpg`)
 * servi sur render.worldofwarcraft.com/<préfixe de la version><région>/character/,
 * ou URL complète ; `null` sans vignette.
 */
export function characterRenderUrl(
  thumbnail: string | null | undefined,
  region: string | null | undefined,
  variant: 'avatar' | 'inset' | 'main-raw' = 'avatar',
  gameVersion: GameVersionId | null | undefined = DEFAULT_GAME_VERSION,
): string | null {
  if (!thumbnail) return null;
  const prefix = getGameVersion(gameVersion ?? DEFAULT_GAME_VERSION).renderRegionPrefix;
  const base = /^https?:\/\//.test(thumbnail)
    ? thumbnail
    : `https://render.worldofwarcraft.com/${prefix}${(region || 'eu').toLowerCase()}/character/${thumbnail}`;
  if (variant === 'avatar') return base;
  const extension = variant === 'main-raw' ? 'png' : 'jpg';
  return base.replace(/-avatar\.jpg$/, `-${variant}.${extension}`);
}

/**
 * Personnages d'une version. Un personnage sans `gameVersion` (réponse d'une
 * API antérieure) est un personnage Retail.
 */
export function charactersOfVersion<T extends { gameVersion?: string | null }>(
  characters: readonly T[] | null | undefined,
  gameVersion: GameVersionId,
): T[] {
  return (characters ?? []).filter((c) => (c.gameVersion ?? DEFAULT_GAME_VERSION) === gameVersion);
}

const STORAGE_KEY = 'simslens_game_version';

/** Dernière version choisie (sélecteur du header, écran d'accueil). */
export function getStoredGameVersion(): GameVersionId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isGameVersion(stored) ? stored : DEFAULT_GAME_VERSION;
  } catch {
    return DEFAULT_GAME_VERSION;
  }
}

export function storeGameVersion(gameVersion: GameVersionId): void {
  try {
    localStorage.setItem(STORAGE_KEY, gameVersion);
  } catch {
    // stockage indisponible (navigation privée) : le choix vaut pour la page
  }
}
