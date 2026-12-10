/**
 * Ce que le front reçoit d'une version (GET /1/game-versions) : la définition
 * du registre, sans ce qui ne sert qu'au serveur (namespaces, ids de région
 * Blizzard, types d'objet par emplacement).
 *
 * Le front charge cette configuration au démarrage et n'en garde aucune
 * copie : app/src/config/gameVersions.
 */

import { VALID_SLOTS } from '../constants/wow';
import { GAME_VERSION_IDS, GAME_VERSIONS, selectableRegionsOf, wishlistSlotsOf } from '.';
import type {
  GameVersionClass,
  GameVersionFeatures,
  GameVersionId,
  GameVersionScope,
} from './types';

export interface PublicGameVersion {
  id: GameVersionId;
  label: string;
  scopes: GameVersionScope[];
  continuousProgression: boolean;
  defaultScope: { extension: string; season: string } | null;
  /** Codes de région proposés à la création d'une guilde. */
  regions: string[];
  rulesets: { slug: string; name: string; upcoming: boolean }[] | null;
  difficulties: string[];
  itemKeyOffset: number;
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

export function toPublicGameVersion(id: GameVersionId): PublicGameVersion {
  const version = GAME_VERSIONS[id];
  const slots = wishlistSlotsOf(id);
  return {
    id,
    label: version.label,
    scopes: version.scopes,
    continuousProgression: version.continuousProgression,
    defaultScope: version.defaultScope,
    regions: selectableRegionsOf(id),
    rulesets:
      version.rulesets?.map((r) => ({ slug: r.slug, name: r.name, upcoming: !!r.upcoming })) ??
      null,
    difficulties: version.difficulties,
    itemKeyOffset: version.itemKeyOffset,
    wowheadSegment: version.wowheadSegment,
    renderRegionPrefix: version.blizzard.renderRegionPrefix,
    slots,
    extraWeaponSlots: slots.filter((s) => !VALID_SLOTS.includes(s)),
    classes: version.classes,
    features: version.features,
  };
}

/** Toutes les versions, Retail d'abord. */
export function listPublicGameVersions(): PublicGameVersion[] {
  return GAME_VERSION_IDS.map(toPublicGameVersion);
}
