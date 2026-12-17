/**
 * Verrou des wishlists (SIMS-149).
 *
 * Un officier verrouille les wishlists de sa guilde (`realms.wishlistLocked`),
 * par exemple avant une attribution du loot : les joueurs les consultent mais
 * ne les modifient plus. Les rôles qui ont `edit_locked_wishlist` (officiers)
 * passent outre.
 */

import { prisma } from '../../data';
import { Permission } from '../../shared/config/permissions/permissions';
import { roleHasPermission } from '../../shared/realmRolePermissions';
import { WishlistLockedError } from './wishlist.errors';

/** Royaume et rôle de l'appelant, tels que checkPermission les a établis. */
export interface WishlistAccess {
  realmId?: number | null;
  role?: string | null;
}

/**
 * @throws {WishlistLockedError} si les wishlists du royaume sont verrouillées
 *   et que le rôle de l'appelant ne permet pas de passer outre
 */
export async function assertWishlistEditable(access: WishlistAccess = {}): Promise<void> {
  const { realmId, role } = access;
  // Sans royaume établi, les contrôles d'accès en amont ont déjà tranché.
  if (!realmId) return;
  if (roleHasPermission(role, Permission.EDIT_LOCKED_WISHLIST)) return;

  const realm = await prisma.realms.findUnique({
    where: { id: realmId },
    select: { wishlistLocked: true },
  });
  if (realm?.wishlistLocked) throw new WishlistLockedError();
}
