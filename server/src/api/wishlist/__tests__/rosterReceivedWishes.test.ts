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
});

describe('getRosterWishlists', () => {
  it('reads the wishes and the assigned loot of the same guild', async () => {
    const wishes = vi.spyOn(repository, 'getRosterWishlists').mockResolvedValue([wish(1, 500)]);
    const received = vi
      .spyOn(repository, 'getRosterReceivedItems')
      .mockResolvedValue([{ itemId: 500, assignedTo: 1 }]);

    const result = await getRosterWishlists(7);

    expect(wishes).toHaveBeenCalledWith(7);
    expect(received).toHaveBeenCalledWith(7);
    expect(result).toEqual([{ ...wish(1, 500), received: true }]);
  });
});
