/**
 * Verrou des wishlists (SIMS-149).
 *
 * Un officier verrouille les wishlists de sa guilde (`realms.wishlistLocked`),
 * par exemple avant une attribution du loot : les joueurs les consultent mais
 * ne les modifient plus. Les appelants qui ont `edit_locked_wishlist` (par
 * défaut owner, admin et moderator) passent outre.
 */

import { prisma } from '../../data';
import { Permission } from '../../shared/config/permissions/permissions';
import { WishlistLockedError } from './wishlist.errors';

/**
 * Royaume et droits en vigueur de l'appelant, tels que checkPermission les a
 * établis (`req.realmId`, `req.realmPermissions`) : une guilde peut régler qui
 * a `edit_locked_wishlist` (SIMS-150).
 */
export interface WishlistAccess {
  realmId?: number | null;
  permissions?: Record<string, boolean>;
}

/**
 * @throws {WishlistLockedError} si les wishlists du royaume sont verrouillées
 *   et que les droits de l'appelant ne permettent pas de passer outre
 */
export async function assertWishlistEditable(access: WishlistAccess = {}): Promise<void> {
  const { realmId, permissions } = access;
  // Sans royaume établi, les contrôles d'accès en amont ont déjà tranché.
  if (!realmId) return;
  if (permissions?.[Permission.EDIT_LOCKED_WISHLIST] === true) return;

  const realm = await prisma.realms.findUnique({
    where: { id: realmId },
    select: { wishlistLocked: true },
  });
  if (realm?.wishlistLocked) throw new WishlistLockedError();
}
