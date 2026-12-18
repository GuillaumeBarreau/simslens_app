import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  attachRewardTokens,
  getRosterWishlists,
  markReceivedWishes,
} from '../usecases/getRosterWishlists';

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

describe('attachRewardTokens (SIMS-167)', () => {
  it('gives each tier piece the token that drops it, and null to any other item', () => {
    const result = attachRewardTokens(
      [wish(1, 800), wish(2, 801), wish(1, 500, 'neck'), wish(3, null)],
      [
        { rewardItemId: 800, tokenItemId: 700, tokenName: 'Corrupted Pauldrons' },
        { rewardItemId: 801, tokenItemId: 700, tokenName: 'Corrupted Pauldrons' },
      ],
    );
    expect(result.map((w) => [w.tokenItemId, w.tokenName])).toEqual([
      [700, 'Corrupted Pauldrons'],
      [700, 'Corrupted Pauldrons'],
      [null, null],
      [null, null],
    ]);
  });

  it('keeps the first token when several give the same piece', () => {
    const [result] = attachRewardTokens(
      [wish(1, 800)],
      [
        { rewardItemId: 800, tokenItemId: 700, tokenName: 'A' },
        { rewardItemId: 800, tokenItemId: 710, tokenName: 'B' },
      ],
    );
    expect(result).toMatchObject({ tokenItemId: 700, tokenName: 'A' });
  });
});

describe('getRosterWishlists', () => {
  it('reads the wishes and the assigned loot of the same guild', async () => {
    const wishes = vi.spyOn(repository, 'getRosterWishlists').mockResolvedValue([wish(1, 500)]);
    const received = vi
      .spyOn(repository, 'getRosterReceivedItems')
      .mockResolvedValue([{ itemId: 500, assignedTo: 1 }]);
    const tokens = vi.spyOn(repository, 'getTokenRewardsOf').mockResolvedValue([]);
    const rewardTokens = vi.spyOn(repository, 'getRewardTokensOf').mockResolvedValue([]);

    const result = await getRosterWishlists(7);

    expect(wishes).toHaveBeenCalledWith(7);
    expect(received).toHaveBeenCalledWith(7);
    expect(tokens).toHaveBeenCalledWith([500]);
    expect(rewardTokens).toHaveBeenCalledWith([500]);
    expect(result).toEqual([
      { ...wish(1, 500), received: true, tokenItemId: null, tokenName: null },
    ]);
  });

  it('marks the piece of a received token (SIMS-161)', async () => {
    vi.spyOn(repository, 'getRosterWishlists').mockResolvedValue([wish(1, 800)]);
    vi.spyOn(repository, 'getRosterReceivedItems').mockResolvedValue([
      { itemId: 700, assignedTo: 1 },
    ]);
    vi.spyOn(repository, 'getTokenRewardsOf').mockResolvedValue([
      { tokenItemId: 700, rewardItemId: 800 },
    ]);
    vi.spyOn(repository, 'getRewardTokensOf').mockResolvedValue([
      { rewardItemId: 800, tokenItemId: 700, tokenName: 'Corrupted Pauldrons' },
    ]);

    expect(await getRosterWishlists(7)).toEqual([
      { ...wish(1, 800), received: true, tokenItemId: 700, tokenName: 'Corrupted Pauldrons' },
    ]);
  });
});

describe('getRewardTokensOf (SIMS-167)', () => {
  const { prisma } = require('../../../data');

  it('names the token of each piece and ignores a token linked to itself', async () => {
    const links = vi.spyOn(prisma.item_tokens, 'findMany').mockResolvedValue([
      { tokenItemId: 700, rewardItemId: 800 },
      { tokenItemId: 900, rewardItemId: 900 },
    ]);
    const items = vi
      .spyOn(prisma.items, 'findMany')
      .mockResolvedValue([{ id: 700, name: 'Corrupted Pauldrons' }]);

    const rows = await repository.getRewardTokensOf([800, 900]);

    expect(links.mock.calls[0][0]).toMatchObject({ where: { rewardItemId: { in: [800, 900] } } });
    expect(items.mock.calls[0][0]).toMatchObject({ where: { id: { in: [700] } } });
    expect(rows).toEqual([
      { tokenItemId: 700, rewardItemId: 800, tokenName: 'Corrupted Pauldrons' },
    ]);
  });

  it('reads nothing without pieces', async () => {
    const links = vi.spyOn(prisma.item_tokens, 'findMany');
    expect(await repository.getRewardTokensOf([])).toEqual([]);
    expect(links).not.toHaveBeenCalled();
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
