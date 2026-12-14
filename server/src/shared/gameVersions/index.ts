/**
 * Registre des versions de World of Warcraft prises en charge.
 *
 * Toute particularité d'une version (namespaces Blizzard, régions, rulesets,
 * portées, difficultés, emplacements, classes et maîtrises, plage d'ids des
 * objets, fonctionnalités) est déclarée dans sa définition (retail.ts,
 * forever.ts), et nulle part ailleurs : le reste du code interroge ce registre
 * au lieu de tester `=== 'forever'`. Le front reçoit la même définition par
 * GET /1/game-versions (publicConfig.ts) : il n'en garde aucune copie.
 *
 * Ajouter une version : docs/game-versions/README.md.
 */

import { VALID_SLOTS } from '../constants/wow';
import { FOREVER } from './forever';
import { RETAIL } from './retail';
import type {
  GameVersionClass,
  GameVersionDefinition,
  GameVersionFeature,
  GameVersionId,
  GameVersionRuleset,
} from './types';

export type * from './types';

export const DEFAULT_GAME_VERSION: GameVersionId = 'retail';

export const GAME_VERSIONS: Record<GameVersionId, GameVersionDefinition> = {
  retail: RETAIL,
  forever: FOREVER,
};

export const GAME_VERSION_IDS = Object.keys(GAME_VERSIONS) as GameVersionId[];

export function isGameVersion(value: unknown): value is GameVersionId {
  return typeof value === 'string' && Object.hasOwn(GAME_VERSIONS, value);
}

/** Version demandée, ou Retail si la valeur est absente ou inconnue. */
export function resolveGameVersion(value: unknown): GameVersionId {
  return isGameVersion(value) ? value : DEFAULT_GAME_VERSION;
}

export function getGameVersion(id: GameVersionId): GameVersionDefinition {
  return GAME_VERSIONS[id];
}

/** Extensions d'URL d'une version, dans l'ordre d'affichage. */
/**
 * La version propose-t-elle plusieurs difficultés ? Sinon (WoW Forever : une
 * seule), la difficulté n'est ni demandée ni affichée.
 */
export function hasDifficultyChoice(gameVersion: GameVersionId): boolean {
  return getGameVersion(gameVersion).difficulties.length > 1;
}

export function extensionsOf(gameVersion: GameVersionId): string[] {
  return GAME_VERSIONS[gameVersion].scopes.map((s) => s.extension);
}

/** Version à laquelle appartient une portée de contenu (extension d'URL). */
export function gameVersionOfExtension(extension: string | null | undefined): GameVersionId {
  if (!extension) return DEFAULT_GAME_VERSION;
  const match = GAME_VERSION_IDS.find((id) => extensionsOf(id).includes(extension));
  return match ?? DEFAULT_GAME_VERSION;
}

/**
 * Version sans royaumes nommés (WoW Forever) : guildes et personnages
 * adressés sans royaume, personnages identifiés par nom + nom de famille.
 */
export function isRealmless(gameVersion: GameVersionId): boolean {
  return GAME_VERSIONS[gameVersion].rulesets !== null;
}

/**
 * Emplacements de la wishlist d'une version : ceux de sa définition, ou les
 * emplacements historiques de Retail (shared/constants/wow.js).
 */
export function wishlistSlotsOf(gameVersion: GameVersionId): string[] {
  const types = GAME_VERSIONS[gameVersion].slotInventoryTypes;
  return types ? Object.keys(types) : [...VALID_SLOTS];
}

/** Id interne (items.id) d'un objet Blizzard dans une version. */
export function toInternalItemId(gameVersion: GameVersionId, blizzardId: number): number {
  return GAME_VERSIONS[gameVersion].itemKeyOffset + blizzardId;
}

/** Id Blizzard d'un objet à partir de son id interne et de sa version. */
export function toBlizzardItemId(gameVersion: GameVersionId, internalId: number): number {
  return internalId - GAME_VERSIONS[gameVersion].itemKeyOffset;
}

/**
 * Namespace Blizzard d'une version : static-<r>, dynamic-<r>, profile-<r> pour
 * Retail ; static-forever-<r>, dynamic-forever-<r>, profile-forever-<r> pour
 * Forever (le static se résout côté Blizzard vers la build courante, ex.
 * static-1.60.1_70399-forever-eu).
 */
export function blizzardNamespace(
  gameVersion: GameVersionId,
  kind: 'static' | 'dynamic' | 'profile',
  apiRegion: string,
): string {
  return `${kind}${GAME_VERSIONS[gameVersion].blizzard.namespaceSuffix}-${apiRegion.toLowerCase()}`;
}

/** Région d'API Blizzard d'un code de région stocké (EU, NA, US…). */
export function apiRegionOf(gameVersion: GameVersionId, regionCode: string | null | undefined) {
  const code = (regionCode || 'EU').toUpperCase();
  const region = GAME_VERSIONS[gameVersion].regions.find((r) => r.code === code);
  return region?.apiRegion ?? null;
}

export function isRegionOf(gameVersion: GameVersionId, regionCode: string): boolean {
  return apiRegionOf(gameVersion, regionCode) !== null;
}

/** Codes de région de toutes les versions (validation des entrées). */
export const ALL_REGION_CODES: string[] = [
  ...new Set(GAME_VERSION_IDS.flatMap((id) => GAME_VERSIONS[id].regions.map((r) => r.code))),
];

/** Codes de région proposés à la création d'une guilde (sans les alias). */
export function selectableRegionsOf(gameVersion: GameVersionId): string[] {
  return GAME_VERSIONS[gameVersion].regions.filter((r) => !r.alias).map((r) => r.code);
}

export function isRulesetOf(gameVersion: GameVersionId, slug: string): boolean {
  const rulesets = GAME_VERSIONS[gameVersion].rulesets;
  return !!rulesets && rulesets.some((r) => r.slug === slug && !r.upcoming);
}

/** Ruleset d'une version à partir de son id Blizzard (profil de personnage, guilde). */
export function rulesetByBlizzardId(
  gameVersion: GameVersionId,
  blizzardId: number | null | undefined,
): GameVersionRuleset | null {
  if (blizzardId == null) return null;
  return GAME_VERSIONS[gameVersion].rulesets?.find((r) => r.blizzardId === blizzardId) ?? null;
}

/** Classe jouable d'une version, par id Blizzard ou par nom normalisé. */
export function classOf(
  gameVersion: GameVersionId,
  idOrKey: number | string | null | undefined,
): GameVersionClass | null {
  if (idOrKey == null) return null;
  return (
    GAME_VERSIONS[gameVersion].classes.find((c) =>
      typeof idOrKey === 'number' ? c.id === idOrKey : c.key === idOrKey,
    ) ?? null
  );
}

export function hasFeature(gameVersion: GameVersionId, feature: GameVersionFeature) {
  return GAME_VERSIONS[gameVersion].features[feature];
}

/**
 * Une ligne (personnage, guilde…) relève-t-elle d'une version qui offre cette
 * fonctionnalité ? Sans version renseignée : Retail.
 * Sert à filtrer les traitements de masse (synchronisations planifiées).
 */
export function supportsFeature(
  row: { gameVersion?: string | null },
  feature: GameVersionFeature,
): boolean {
  return hasFeature(resolveGameVersion(row.gameVersion), feature);
}
