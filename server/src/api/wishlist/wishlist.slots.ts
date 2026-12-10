/**
 * Emplacements de la wishlist selon la version du jeu (registre :
 * shared/gameVersions, wishlistSlotsOf).
 */

import { GAME_VERSION_IDS, type GameVersionId, wishlistSlotsOf } from '../../shared/gameVersions';

export function slotsOf(gameVersion: GameVersionId): string[] {
  return wishlistSlotsOf(gameVersion);
}

export function isSlotOf(gameVersion: GameVersionId, slot: string): boolean {
  return wishlistSlotsOf(gameVersion).includes(slot);
}

/** Tous les emplacements connus, toutes versions confondues (validation des routes). */
export const ALL_SLOTS: string[] = [...new Set(GAME_VERSION_IDS.flatMap(wishlistSlotsOf))];
