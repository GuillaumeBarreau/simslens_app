import {
  buildCatalog,
  type CatalogBoss,
  type CatalogRaid,
} from 'pages/LootCatalogPage/lootCatalog';

import {
  buildItemDemand,
  buildLootDemand,
  buildRosterMembers,
  lootGroupKey,
  lootKeyName,
  lootKeyOf,
  matchMembers,
  type RosterWish,
  summarizeRosterLoot,
} from '.';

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

  it('carries the unconfirmed mark of a loot only one source gives to its boss', () => {
    const flagged: CatalogBoss[] = [
      {
        id: 99,
        name: "Del'lynar Songwood",
        raidId: 1,
        order: 7,
        loot: [
          { ...item(900, 'Circlet of Preserved Moments'), unconfirmed: true },
          item(901, 'Riftbite'),
        ],
      },
    ];
    const [group] = buildLootDemand(buildCatalog(raids, flagged), []);
    expect(group.rows.map((row) => [row.name, row.unconfirmed ?? false])).toEqual([
      ['Circlet of Preserved Moments', true],
      ['Riftbite', false],
    ]);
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

describe('roster members and selection (SIMS-128)', () => {
  const wishes = [
    wish(1, 'Zoe', 101, { slot: 'feet' }),
    wish(1, 'Zoe', 100, { slot: 'shoulders', received: true }),
    wish(2, 'Abel', 101, { slot: 'feet', received: true }),
    wish(3, 'Milo', 200, { slot: 'head' }),
    wish(4, 'Nora', 100, { slot: 'shoulders' }),
    wish(4, 'Nora', 101, { slot: 'feet' }),
  ];
  const guild = [
    { id: 1, name: 'Zoe', class: 'mage' },
    { id: 9, name: 'Ines', class: 'priest' },
  ];
  const members = buildRosterMembers(wishes, guild);

  it('lists the characters with a wishlist, then those of the guild without one', () => {
    expect(members.map((m) => [m.character.name, Object.keys(m.itemsBySlot).length])).toEqual([
      ['Zoe', 2],
      ['Abel', 1],
      ['Milo', 1],
      ['Nora', 2],
      ['Ines', 0],
    ]);
  });

  it('keeps every member when nothing is selected', () => {
    expect(matchMembers(members, null)).toHaveLength(5);
  });

  it('keeps who wants the selected item, those still seeking first', () => {
    const matches = matchMembers(members, new Set([101]));
    expect(matches.map((m) => [m.member.character.name, m.seeking, m.received])).toEqual([
      ['Nora', 1, 0],
      ['Zoe', 1, 0],
      ['Abel', 0, 1],
    ]);
    expect(matches[0].matchedSlots).toEqual(['feet']);
  });

  it('counts, for the loot of a boss, how many items each member still seeks', () => {
    const matches = matchMembers(members, new Set([100, 101]));
    expect(matches.map((m) => [m.member.character.name, m.seeking, m.received])).toEqual([
      ['Nora', 2, 0],
      ['Zoe', 1, 1],
      ['Abel', 0, 1],
    ]);
  });

  it('counts once an item wished in two slots', () => {
    const rings = buildRosterMembers([
      wish(1, 'Zoe', 300, { slot: 'finger1' }),
      wish(1, 'Zoe', 300, { slot: 'finger2' }),
    ]);
    expect(matchMembers(rings, new Set([300]))[0]).toMatchObject({
      matchedSlots: ['finger1', 'finger2'],
      seeking: 1,
    });
  });

  it('sums up the roster: members, wishlists, items sought and wishes pending', () => {
    expect(summarizeRosterLoot(members)).toEqual({
      members: 5,
      withWishlist: 4,
      itemsSought: 3,
      wishesPending: 4,
    });
  });

  it('gives a stable key to a boss group and to an off-boss category', () => {
    expect(lootGroupKey({ bossId: 10 })).toBe('boss-10');
    expect(lootGroupKey({ bossId: null, source: 'craft' })).toBe('source-craft');
    expect(lootGroupKey({ bossId: null })).toBe('source-none');
  });
});

describe('pièces de set : demande par jeton (SIMS-167)', () => {
  // L'objet 100 joue le jeton que Chillhowl donne ; 900 à 902 en sont les pièces.
  const piece = (characterId: number, name: string, itemId: number, received = false) =>
    wish(characterId, name, itemId, {
      slot: 'shoulder',
      tokenItemId: 100,
      tokenName: 'Corrupted Pauldrons',
      received,
    });
  const wishes = [
    piece(1, 'Gala', 900),
    piece(2, 'Thrall', 901),
    piece(3, 'Gul', 902, true),
    wish(4, 'Milo', 200),
  ];

  it('gives a tier piece the key and the name of its token', () => {
    expect(lootKeyOf(wishes[0])).toBe(100);
    expect(lootKeyName(wishes[0])).toBe('Corrupted Pauldrons');
    expect(lootKeyOf(wishes[3])).toBe(200);
    expect(lootKeyName(wishes[3])).toBe('item 200');
  });

  it('counts every piece of a token on the token', () => {
    const demand = buildItemDemand(wishes);
    expect(demand.get(100)).toMatchObject({ seeking: 2, received: 1 });
    expect(demand.get(100)?.wishers.map((w) => w.name)).toEqual(['Gala', 'Thrall', 'Gul']);
    expect(demand.get(900)).toBeUndefined();
  });

  it('shows the demand on the boss row of the token, not as off-boss pieces', () => {
    const groups = buildLootDemand(catalog, wishes);
    const tokenRow = groups[0].rows.find((r) => r.itemId === 100);
    expect(tokenRow?.demand).toMatchObject({ seeking: 2, received: 1 });
    expect(groups.flatMap((g) => g.rows).map((r) => r.itemId)).not.toContain(900);
  });

  it('selecting the token keeps every member who wants one of its pieces', () => {
    const members = buildRosterMembers(wishes);
    const matched = matchMembers(members, new Set([100]));
    expect(matched.map((m) => m.member.character.name)).toEqual(['Gala', 'Thrall', 'Gul']);
    expect(matched.map((m) => m.matchedSlots)).toEqual([['shoulder'], ['shoulder'], ['shoulder']]);
  });
});
