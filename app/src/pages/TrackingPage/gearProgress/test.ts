import { buildItemDemand, type RosterWish } from 'pages/WishlistPage/rosterLoot';
import type { ImportedLootRow } from 'services/tracking.service';
import { describe, expect, it } from 'vitest';

import {
  buildGearProgress,
  countByProgress,
  matchesProgress,
  wantsItem,
  wishedItemOptions,
} from '.';

const wish = (characterId: number, slot: string, itemId: number, received = false): RosterWish => ({
  slot,
  itemId,
  itemName: `Item ${itemId}`,
  received,
  specializationId: 1,
  character: { id: characterId, name: `P${characterId}`, class: 'warrior' },
});

const loot = (id: number, date: string): ImportedLootRow => ({ id, date, itemID: 1 });

describe('buildGearProgress', () => {
  const wishes = [
    wish(1, 'head', 100, true),
    wish(1, 'chest', 200),
    wish(1, 'finger1', 300),
    wish(1, 'finger2', 300),
    wish(2, 'chest', 200),
    wish(2, 'head', 101, true),
  ];
  const demand = buildItemDemand(wishes);
  const progress = buildGearProgress(wishes, demand, {
    1: [loot(9, '18/12/26'), loot(4, '11/12/26')],
    3: [loot(5, '11/12/26')],
  });

  it('counts each wished item once, and the ones already received', () => {
    expect(progress.get(1)).toMatchObject({ total: 3, received: 1, percent: 33 });
    expect(progress.get(2)).toMatchObject({ total: 2, received: 1, percent: 50 });
  });

  it('lists the items still awaited by another character too', () => {
    expect(progress.get(1)?.contested).toEqual([200]);
    expect(progress.get(2)?.contested).toEqual([200]);
  });

  it('keeps the imported loot, latest first, even without a wishlist', () => {
    expect(progress.get(1)).toMatchObject({ loots: 2, lastLootDate: '18/12/26' });
    expect(progress.get(3)).toMatchObject({ total: 0, loots: 1, itemsBySlot: {} });
  });

  it('counts an item wished in two slots as received as soon as one wish is', () => {
    const rings = [wish(4, 'finger1', 300), wish(4, 'finger2', 300, true)];
    const ringProgress = buildGearProgress(rings, buildItemDemand(rings), {});
    expect(ringProgress.get(4)).toMatchObject({ total: 1, received: 1, contested: [] });
  });

  it('tells who wants an item', () => {
    expect(wantsItem(progress.get(1), 300)).toBe(true);
    expect(wantsItem(progress.get(2), 300)).toBe(false);
    expect(wantsItem(undefined, 300)).toBe(false);
  });
});

describe('progress filters', () => {
  const wishes = [wish(1, 'head', 100, true), wish(2, 'head', 100), wish(2, 'chest', 200)];
  const progress = buildGearProgress(wishes, buildItemDemand(wishes), {});

  it('sorts characters into complete, missing and without wishlist', () => {
    expect(matchesProgress(progress.get(1), 'complete')).toBe(true);
    expect(matchesProgress(progress.get(2), 'missing')).toBe(true);
    expect(matchesProgress(undefined, 'no_wishlist')).toBe(true);
    expect(matchesProgress(undefined, 'missing')).toBe(false);
  });

  it('counts the characters of each state', () => {
    expect(countByProgress([1, 2, 3], progress)).toEqual({
      all: 3,
      missing: 1,
      complete: 1,
      contested: 0,
      no_wishlist: 1,
    });
  });
});

describe('wishedItemOptions', () => {
  it('lists the wished items, most awaited first', () => {
    const wishes = [wish(1, 'head', 100), wish(2, 'head', 100), wish(1, 'chest', 200, true)];
    expect(wishedItemOptions(wishes, buildItemDemand(wishes))).toEqual([
      { itemId: 100, name: 'Item 100', seeking: 2, received: 0 },
      { itemId: 200, name: 'Item 200', seeking: 0, received: 1 },
    ]);
  });
});
