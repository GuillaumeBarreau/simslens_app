/**
 * Propriétaire d'une wishlist (SIMS-154).
 *
 * `manage_wishlist` permet de modifier **sa** wishlist : checkPermission
 * vérifie seulement que le personnage est dans la guilde. Sans ce contrôle,
 * un membre modifiait par l'API la wishlist de n'importe quel personnage de
 * sa guilde. Les appelants qui ont `edit_roster` dans la guilde (officiers,
 * par défaut owner, admin et moderator) gardent l'accès à toutes.
 */

import { Permission } from '../../shared/config/permissions/permissions';
import characterRepo from '../character/character.repository';
import { WishlistNotOwnedError } from './wishlist.errors';

/** Appelant et droits en vigueur, tels que checkPermission les a établis. */
export interface WishlistOwnerAccess {
  userId?: string | null;
  permissions?: Record<string, boolean>;
}

/**
 * @throws {WishlistNotOwnedError} si le personnage n'est pas à l'appelant et
 *   que ses droits ne lui ouvrent pas les wishlists des autres joueurs
 */
export async function assertOwnWishlist(
  characterId: number,
  { userId, permissions }: WishlistOwnerAccess,
): Promise<void> {
  if (permissions?.[Permission.EDIT_ROSTER] === true) return;

  const character = await characterRepo.findCharacterById(characterId);
  if (!userId || !character?.userId || String(character.userId) !== String(userId)) {
    throw new WishlistNotOwnedError();
  }
}
