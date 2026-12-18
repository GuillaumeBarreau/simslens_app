import { afterEach, describe, expect, it, vi } from 'vitest';

import { getRosterWishlists, markReceivedWishes } from '../usecases/getRosterWishlists';

const repository = require('../wishlist.repository');

afterEach(() => {
  vi.restoreAllMocks();
});

const wish = (characterId: number, itemId: number | null, slot = 'head') => ({
  slot,
  itemId,
  character: { id: characterId },
});

describe('markReceivedWishes', () => {
  it('marks a wish received only for the character the item was assigned to', () => {
    const result = markReceivedWishes(
      [wish(1, 500), wish(2, 500), wish(1, 600, 'neck')],
      [{ itemId: 500, assignedTo: 1 }],
    );
    expect(result.map((w) => w.received)).toEqual([true, false, false]);
  });

  it('keeps the other fields of the wish and ignores unassigned loot', () => {
    const [result] = markReceivedWishes([wish(1, 500)], [{ itemId: 500, assignedTo: null }]);
    expect(result).toEqual({ slot: 'head', itemId: 500, character: { id: 1 }, received: false });
  });

  it('never marks a wish without item', () => {
    const [result] = markReceivedWishes([wish(1, null)], [{ itemId: 500, assignedTo: 1 }]);
    expect(result.received).toBe(false);
  });

  it('counts a received tier token for the pieces it gives (SIMS-161)', () => {
    const result = markReceivedWishes(
      [wish(1, 800), wish(2, 800), wish(1, 801)],
      [{ itemId: 700, assignedTo: 1 }],
      [
        { tokenItemId: 700, rewardItemId: 800 },
        { tokenItemId: 700, rewardItemId: 801 },
      ],
    );
    expect(result.map((w) => w.received)).toEqual([true, false, true]);
  });
});

describe('getRosterWishlists', () => {
  it('reads the wishes and the assigned loot of the same guild', async () => {
    const wishes = vi.spyOn(repository, 'getRosterWishlists').mockResolvedValue([wish(1, 500)]);
    const received = vi
      .spyOn(repository, 'getRosterReceivedItems')
      .mockResolvedValue([{ itemId: 500, assignedTo: 1 }]);
    const tokens = vi.spyOn(repository, 'getTokenRewardsOf').mockResolvedValue([]);

    const result = await getRosterWishlists(7);

    expect(wishes).toHaveBeenCalledWith(7);
    expect(received).toHaveBeenCalledWith(7);
    expect(tokens).toHaveBeenCalledWith([500]);
    expect(result).toEqual([{ ...wish(1, 500), received: true }]);
  });

  it('marks the piece of a received token (SIMS-161)', async () => {
    vi.spyOn(repository, 'getRosterWishlists').mockResolvedValue([wish(1, 800)]);
    vi.spyOn(repository, 'getRosterReceivedItems').mockResolvedValue([
      { itemId: 700, assignedTo: 1 },
    ]);
    vi.spyOn(repository, 'getTokenRewardsOf').mockResolvedValue([
      { tokenItemId: 700, rewardItemId: 800 },
    ]);

    expect(await getRosterWishlists(7)).toEqual([{ ...wish(1, 800), received: true }]);
  });
});

describe('getRosterReceivedItems', () => {
  const { prisma } = require('../../../data');

  it('merges loot assigned in the app and loot imported from RCLootCouncil (SIMS-161)', async () => {
    vi.spyOn(prisma.instance_loots, 'findMany').mockResolvedValue([{ itemId: 500, assignedTo: 1 }]);
    const imported = vi
      .spyOn(prisma.imported_loots, 'findMany')
      .mockResolvedValue([{ itemID: 1_000_279_033, characterID: 2 }]);

    const rows = await repository.getRosterReceivedItems(7);

    expect(imported.mock.calls[0][0]).toMatchObject({
      where: { characters_imported_loots_characterIDTocharacters: { realmId: 7 } },
    });
    expect(rows).toEqual([
      { itemId: 500, assignedTo: 1 },
      { itemId: 1_000_279_033, assignedTo: 2 },
    ]);
  });
});
