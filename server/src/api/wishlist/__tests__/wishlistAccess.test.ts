// Propriétaire d'une wishlist (SIMS-154).

import { defaultPermissions } from '../../../shared/realmRolePermissions';
import { assertOwnWishlist } from '../wishlist.access';

const findCharacterById = vi.fn();

vi.mock('../../character/character.repository', () => ({
  default: { findCharacterById: (...a: unknown[]) => findCharacterById(...a) },
}));

const member = defaultPermissions('member');

beforeEach(() => {
  findCharacterById.mockReset().mockResolvedValue({ id: 5, realmId: 3, userId: 'u1' });
});

describe('assertOwnWishlist', () => {
  it('lets a member change the wishlist of his own character', async () => {
    await expect(
      assertOwnWishlist(5, { userId: 'u1', permissions: member }),
    ).resolves.toBeUndefined();
    expect(findCharacterById).toHaveBeenCalledWith(5);
  });

  it("refuses a member the wishlist of another player's character", async () => {
    await expect(assertOwnWishlist(5, { userId: 'u2', permissions: member })).rejects.toMatchObject(
      { statusCode: 403, code: 'wishlist_not_owned' },
    );
  });

  it('compares user ids whatever their type', async () => {
    findCharacterById.mockResolvedValue({ id: 5, realmId: 3, userId: 42 });
    await expect(
      assertOwnWishlist(5, { userId: '42', permissions: member }),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['a character nobody claimed', { id: 5, realmId: 3, userId: null }],
    ['an unknown character', null],
  ])('refuses %s', async (_label, character) => {
    findCharacterById.mockResolvedValue(character);
    await expect(assertOwnWishlist(5, { userId: 'u1', permissions: member })).rejects.toMatchObject(
      { code: 'wishlist_not_owned' },
    );
  });

  it('refuses a caller without user id', async () => {
    await expect(assertOwnWishlist(5, { permissions: member })).rejects.toMatchObject({
      code: 'wishlist_not_owned',
    });
  });

  it.each(['owner', 'admin', 'moderator'])(
    'lets the %s change any wishlist, without reading the character',
    async (role) => {
      await expect(
        assertOwnWishlist(5, { userId: 'u2', permissions: defaultPermissions(role) }),
      ).resolves.toBeUndefined();
      expect(findCharacterById).not.toHaveBeenCalled();
    },
  );

  it('follows the guild permissions (SIMS-150)', async () => {
    await expect(
      assertOwnWishlist(5, { userId: 'u2', permissions: { ...member, edit_roster: true } }),
    ).resolves.toBeUndefined();
  });

  it('refuses a caller whose permissions are unknown, unless he owns the character', async () => {
    await expect(assertOwnWishlist(5, { userId: 'u2' })).rejects.toMatchObject({
      code: 'wishlist_not_owned',
    });
    await expect(assertOwnWishlist(5, { userId: 'u1' })).resolves.toBeUndefined();
  });
});
