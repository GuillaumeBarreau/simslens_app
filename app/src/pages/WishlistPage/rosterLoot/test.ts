import {
  buildCatalog,
  type CatalogBoss,
  type CatalogRaid,
} from 'pages/LootCatalogPage/lootCatalog';

import { buildItemDemand, buildLootDemand, type RosterWish } from '.';

const item = (id: number, name: string, inventoryType = 1) => ({
  id,
  name,
  icon: 'inv_icon',
  quality: 4,
  itemLevel: 65,
  inventoryType,
  allowableClasses: null,
});

const raids: CatalogRaid[] = [
  { id: 1, name: 'Barrow Deeps', sortOrder: 1 },
  { id: 2, name: 'Hyjal Summit', sortOrder: 2 },
];
const bosses: CatalogBoss[] = [
  {
    id: 10,
    name: 'Chillhowl',
    raidId: 1,
    order: 1,
    loot: [item(100, 'Auroral Epaulets', 3), item(101, 'Snowrunners', 8)],
  },
  { id: 20, name: 'Council of Thorns', raidId: 2, order: 1, loot: [item(200, 'Thorn Crown')] },
];
const catalog = buildCatalog(raids, bosses);

const wish = (
  characterId: number,
  name: string,
  itemId: number,
  overrides: Partial<RosterWish> = {},
): RosterWish => ({
  slot: 'head',
  itemId,
  itemName: `item ${itemId}`,
  specializationId: 1,
  character: { id: characterId, name, class: 'mage' },
  ...overrides,
});

describe('buildItemDemand', () => {
  it('counts who still seeks an item and who already received it', () => {
    const demand = buildItemDemand([
      wish(1, 'Zoe', 100),
      wish(2, 'Abel', 100, { received: true }),
      wish(3, 'Milo', 100),
    ]);
    expect(demand.get(100)).toMatchObject({ seeking: 2, received: 1 });
    // Ceux qui cherchent encore d'abord, par nom ; les servis ensuite.
    expect(demand.get(100)?.wishers.map((w) => w.name)).toEqual(['Milo', 'Zoe', 'Abel']);
  });

  it('counts a character once when the item fills two of their slots', () => {
    const demand = buildItemDemand([
      wish(1, 'Zoe', 300, { slot: 'finger1' }),
      wish(1, 'Zoe', 300, { slot: 'finger2', received: true }),
    ]);
    expect(demand.get(300)).toMatchObject({ seeking: 0, received: 1 });
    expect(demand.get(300)?.wishers).toHaveLength(1);
  });
});

describe('buildLootDemand', () => {
  const wishes = [
    wish(1, 'Zoe', 101),
    wish(2, 'Abel', 101),
    wish(3, 'Milo', 200, { received: true }),
  ];

  it('keeps the bosses in catalog order and sorts their items by demand', () => {
    const groups = buildLootDemand(catalog, wishes);
    expect(groups.map((g) => g.bossName)).toEqual(['Chillhowl', 'Council of Thorns']);
    expect(groups[0].rows.map((r) => r.name)).toEqual(['Snowrunners', 'Auroral Epaulets']);
    expect(groups[0].seeking).toBe(2);
    expect(groups[1].seeking).toBe(0);
  });

  it('keeps only the items someone still seeks', () => {
    const groups = buildLootDemand(catalog, wishes, { onlySeeking: true });
    expect(groups.map((g) => g.rows.map((r) => r.name))).toEqual([['Snowrunners']]);
  });

  it('filters by raid and by boss', () => {
    expect(buildLootDemand(catalog, wishes, { raidId: 2 }).map((g) => g.bossId)).toEqual([20]);
    expect(buildLootDemand(catalog, wishes, { bossId: 10 }).map((g) => g.bossId)).toEqual([10]);
  });

  it('searches item, boss and character names without case or accents', () => {
    const named = [wish(1, 'Zoé', 101)];
    expect(buildLootDemand(catalog, named, { search: 'zoe' })[0].rows.map((r) => r.itemId)).toEqual(
      [101],
    );
    expect(buildLootDemand(catalog, named, { search: 'THORN' }).map((g) => g.bossId)).toEqual([20]);
    expect(buildLootDemand(catalog, named, { search: 'epaulets' })[0].rows).toHaveLength(1);
    expect(buildLootDemand(catalog, named, { search: 'nothing' })).toEqual([]);
  });

  it('lists wished items no boss drops in a last group, unless a boss filter is set', () => {
    const withCraft = [...wishes, wish(4, 'Nora', 900, { itemName: 'Crafted Belt' })];
    const groups = buildLootDemand(catalog, withCraft);
    expect(groups.at(-1)).toMatchObject({ bossId: null, seeking: 1 });
    expect(groups.at(-1)?.rows[0]).toMatchObject({ itemId: 900, name: 'Crafted Belt', slot: null });
    expect(buildLootDemand(catalog, withCraft, { raidId: 1 }).some((g) => g.bossId === null)).toBe(
      false,
    );
  });

  it('splits the items no boss drops by category: crafting, PvP, then the rest', () => {
    const offBoss = [
      wish(1, 'Zoe', 901, { source: 'other' }),
      wish(2, 'Abel', 902, { source: 'pvp' }),
      wish(3, 'Milo', 903, { source: 'craft' }),
      wish(4, 'Nora', 904, { source: 'craft' }),
      wish(5, 'Ines', 905),
    ];
    const groups = buildLootDemand(catalog, offBoss).filter((g) => g.bossId === null);
    expect(groups.map((g) => [g.source, g.rows.length])).toEqual([
      ['craft', 2],
      ['pvp', 1],
      ['other', 1],
      [null, 1],
    ]);
  });
});
