// Historique des wishlists (SIMS-205) : un changement de priorité seul ne
// trace rien ; un changement d'objet ou un premier ajout est tracé.

const { logWishlistUpdate, assertWishlistEditable, assertOwnWishlist } = vi.hoisted(() => ({
  logWishlistUpdate: vi.fn(),
  assertWishlistEditable: vi.fn(),
  assertOwnWishlist: vi.fn(),
}));

vi.mock('../../activity_log/activity_log.utils', () => ({ logWishlistUpdate }));
vi.mock('../wishlist.lock', () => ({ assertWishlistEditable }));
vi.mock('../wishlist.access', () => ({ assertOwnWishlist }));

import { updateWishlistItem } from '../usecases/updateWishlistItem';

const { prisma } = require('../../../data');
const repo = require('../wishlist.repository');

function serveSlot(
  current: { slot: string; itemId: number | null; priority: number } | null,
  { characterVersion = 'retail', itemVersion = 'retail' as string | null } = {},
) {
  vi.spyOn(repo, 'getCharacterGameVersion').mockResolvedValue(characterVersion);
  vi.spyOn(repo, 'getItemGameVersion').mockResolvedValue(itemVersion);
  vi.spyOn(repo, 'specBelongsToCharacter').mockResolvedValue(true);
  vi.spyOn(repo, 'getCharacterWishlist').mockResolvedValue(current ? [current] : []);
  vi.spyOn(prisma.characters, 'findUnique').mockResolvedValue({ name: 'Thrall', realmId: 3 });
  return vi.spyOn(repo, 'setWishlistItem').mockResolvedValue(1);
}

beforeEach(() => {
  logWishlistUpdate.mockReset();
  assertWishlistEditable.mockReset().mockResolvedValue(undefined);
  assertOwnWishlist.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('updateWishlistItem — activity log', () => {
  it('does not log a priority change on the same item', async () => {
    const setItem = serveSlot({ slot: 'head', itemId: 100, priority: 0 });

    await updateWishlistItem(31, 262, 'head', 100, 5, 'user-1');

    expect(setItem).toHaveBeenCalledWith(31, 262, 'head', 100, 5);
    expect(logWishlistUpdate).not.toHaveBeenCalled();
  });

  it('logs a change of item', async () => {
    serveSlot({ slot: 'head', itemId: 100, priority: 2 });

    await updateWishlistItem(31, 262, 'head', 101, 2, 'user-1');

    expect(logWishlistUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ oldItemId: 100, newItemId: 101, realmId: 3, slot: 'head' }),
    );
  });

  it('logs the first item of a slot', async () => {
    serveSlot(null);

    await updateWishlistItem(31, 262, 'head', 100, 0, 'user-1');

    expect(logWishlistUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ oldItemId: null, newItemId: 100 }),
    );
  });
});

describe('updateWishlistItem — game versions', () => {
  const FOREVER_ITEM = 1_000_278_555;

  it('adds a Forever item to a Forever character', async () => {
    const setItem = serveSlot(null, { characterVersion: 'forever', itemVersion: 'forever' });

    await updateWishlistItem(31, 262, 'hands', FOREVER_ITEM, 0, 'user-1');

    expect(setItem).toHaveBeenCalledWith(31, 262, 'hands', FOREVER_ITEM, 0);
  });

  it('refuses a Retail item in a Forever wishlist', async () => {
    const setItem = serveSlot(null, { characterVersion: 'forever', itemVersion: 'retail' });

    await expect(updateWishlistItem(31, 262, 'head', 212000, 0, 'user-1')).rejects.toMatchObject({
      status: 400,
    });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('refuses a Forever item in a Retail wishlist', async () => {
    const setItem = serveSlot(null, { characterVersion: 'retail', itemVersion: 'forever' });

    await expect(
      updateWishlistItem(31, 262, 'head', FOREVER_ITEM, 0, 'user-1'),
    ).rejects.toMatchObject({ status: 400 });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown item', async () => {
    const setItem = serveSlot(null, { itemVersion: null });

    await expect(updateWishlistItem(31, 262, 'head', 42, 0, 'user-1')).rejects.toMatchObject({
      status: 404,
    });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('accepts the ranged slot for Forever only', async () => {
    serveSlot(null, { characterVersion: 'forever', itemVersion: 'forever' });
    await expect(updateWishlistItem(31, 262, 'ranged', FOREVER_ITEM, 0, 'user-1')).resolves.toEqual(
      { success: true },
    );

    vi.restoreAllMocks();
    serveSlot(null);
    await expect(updateWishlistItem(31, 262, 'ranged', 100, 0, 'user-1')).rejects.toMatchObject({
      status: 400,
    });
  });

  it('removes an item without looking it up', async () => {
    serveSlot({ slot: 'head', itemId: 100, priority: 0 }, { characterVersion: 'forever' });
    const remove = vi.spyOn(repo, 'removeWishlistItem').mockResolvedValue(1);

    await updateWishlistItem(31, 262, 'head', null, 0, 'user-1');

    expect(remove).toHaveBeenCalledWith(31, 262, 'head');
    expect(repo.getItemGameVersion).not.toHaveBeenCalled();
  });
});

describe('updateWishlistItem — verrou des wishlists (SIMS-149)', () => {
  it('checks the lock with the realm and permissions of the caller', async () => {
    serveSlot(null);

    const access = { realmId: 3, permissions: { edit_locked_wishlist: false } };
    await updateWishlistItem(31, 262, 'head', 100, 0, 'user-1', access);

    expect(assertWishlistEditable).toHaveBeenCalledWith(access);
  });

  it('changes nothing while the wishlists are locked', async () => {
    const setItem = serveSlot({ slot: 'head', itemId: 100, priority: 0 });
    const removeItem = vi.spyOn(repo, 'removeWishlistItem').mockResolvedValue(undefined);
    assertWishlistEditable.mockRejectedValueOnce(
      Object.assign(new Error('locked'), { statusCode: 403, code: 'wishlist_locked' }),
    );

    await expect(
      updateWishlistItem(31, 262, 'head', null, 0, 'user-1', { realmId: 3, permissions: {} }),
    ).rejects.toMatchObject({ code: 'wishlist_locked' });
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(logWishlistUpdate).not.toHaveBeenCalled();
  });
});

describe('updateWishlistItem — propriétaire de la wishlist (SIMS-154)', () => {
  it('checks the owner of the character with the caller and his permissions', async () => {
    serveSlot(null);
    const permissions = { edit_roster: false };

    await updateWishlistItem(31, 262, 'head', 100, 0, 'user-1', { realmId: 3, permissions });

    expect(assertOwnWishlist).toHaveBeenCalledWith(31, { userId: 'user-1', permissions });
  });

  it("changes nothing in another player's wishlist", async () => {
    const setItem = serveSlot(null);
    assertOwnWishlist.mockRejectedValueOnce(
      Object.assign(new Error('not owned'), { statusCode: 403, code: 'wishlist_not_owned' }),
    );

    await expect(
      updateWishlistItem(31, 262, 'head', 100, 0, 'user-2', { realmId: 3, permissions: {} }),
    ).rejects.toMatchObject({ code: 'wishlist_not_owned' });
    expect(setItem).not.toHaveBeenCalled();
    expect(logWishlistUpdate).not.toHaveBeenCalled();
  });
});
