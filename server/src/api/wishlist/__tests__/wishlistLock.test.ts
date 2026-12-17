// Verrou des wishlists par les officiers (SIMS-149).

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock('../../../data', () => ({ prisma: { realms: { findUnique } } }));

import { defaultPermissions } from '../../../shared/realmRolePermissions';
import { assertWishlistEditable } from '../wishlist.lock';

/** Droits par défaut d'un rôle, comme checkPermission les pose sans réglage de guilde. */
const as = (role: string | null | undefined) => ({
  realmId: 3,
  permissions: defaultPermissions(role),
});

function serveRealm(realm: { wishlistLocked: boolean } | null) {
  return findUnique.mockReset().mockResolvedValue(realm);
}

describe('assertWishlistEditable', () => {
  it('lets a member edit while the wishlists are not locked', async () => {
    serveRealm({ wishlistLocked: false });
    await expect(assertWishlistEditable(as('member'))).resolves.toBeUndefined();
  });

  it.each(['member', 'guest', null, undefined])(
    'refuses %s while the wishlists are locked',
    async (role) => {
      serveRealm({ wishlistLocked: true });
      await expect(assertWishlistEditable(as(role))).rejects.toMatchObject({
        statusCode: 403,
        code: 'wishlist_locked',
      });
    },
  );

  it.each(['owner', 'admin', 'moderator'])(
    'lets the %s edit while the wishlists are locked, without reading the realm',
    async (role) => {
      const findRealm = serveRealm({ wishlistLocked: true });
      await expect(assertWishlistEditable(as(role))).resolves.toBeUndefined();
      expect(findRealm).not.toHaveBeenCalled();
    },
  );

  it('reads the lock of the realm checkPermission established', async () => {
    const findRealm = serveRealm({ wishlistLocked: false });
    await assertWishlistEditable(as('member'));
    expect(findRealm).toHaveBeenCalledWith({ where: { id: 3 }, select: { wishlistLocked: true } });
  });

  it('leaves an unknown realm to the access checks upstream', async () => {
    serveRealm(null);
    await expect(assertWishlistEditable({ ...as('member'), realmId: 99 })).resolves.toBeUndefined();
  });

  // Droits réglés par la guilde (SIMS-150) : seuls les droits en vigueur comptent.
  it('follows the guild settings rather than the role', async () => {
    serveRealm({ wishlistLocked: true });
    await expect(
      assertWishlistEditable({ realmId: 3, permissions: { edit_locked_wishlist: true } }),
    ).resolves.toBeUndefined();
    await expect(
      assertWishlistEditable({ realmId: 3, permissions: { edit_locked_wishlist: false } }),
    ).rejects.toMatchObject({ code: 'wishlist_locked' });
  });

  it('refuses a caller whose permissions are unknown', async () => {
    serveRealm({ wishlistLocked: true });
    await expect(assertWishlistEditable({ realmId: 3 })).rejects.toMatchObject({
      code: 'wishlist_locked',
    });
  });
});
