import createError from 'http-errors';

import characterRepo from '../../character/character.repository';
import { assertOwnWishlist } from '../wishlist.access';
import { assertWishlistEditable } from '../wishlist.lock';
import wishlistRepo from '../wishlist.repository';

/**
 * checkPermission vérifie le royaume du personnage cible ; le source doit
 * appartenir au même royaume, sans quoi la copie servirait à lire la wishlist
 * d'un personnage d'une autre guilde (SIMS-173). `permissions` : droits de
 * l'appelant, pour le verrou des wishlists (SIMS-149). La cible doit être un
 * personnage de l'appelant, sauf pour un officier (SIMS-154) ; la source peut
 * être celui d'un autre joueur de la guilde.
 */
export async function copyWishlistFromCharacter(
  targetCharId: number,
  targetSpecId: number,
  sourceCharId: number,
  sourceSpecId: number,
  realmId: number,
  permissions?: Record<string, boolean>,
  userId?: string,
) {
  // Sa propre wishlist, sauf pour un officier (SIMS-154).
  await assertOwnWishlist(targetCharId, { userId, permissions });
  // Wishlists verrouillées par les officiers (SIMS-149).
  await assertWishlistEditable({ realmId, permissions });

  const source = await characterRepo.findCharacterById(sourceCharId);
  if (!source || source.realmId !== realmId) {
    throw createError(403, 'Source character is not in this realm');
  }

  const validTarget = await wishlistRepo.specBelongsToCharacter(targetCharId, targetSpecId);
  if (!validTarget) {
    throw createError(400, `Target specialization ${targetSpecId} does not match character class`);
  }

  const validSource = await wishlistRepo.specBelongsToCharacter(sourceCharId, sourceSpecId);
  if (!validSource) {
    throw createError(400, `Source specialization ${sourceSpecId} does not match character class`);
  }

  return wishlistRepo.copyWishlistFromCharacter(
    targetCharId,
    targetSpecId,
    sourceCharId,
    sourceSpecId,
  );
}
