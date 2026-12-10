import { classesOf, classOf } from 'config/gameVersions';

import {
  buildCatalog,
  type CatalogBoss,
  type CatalogLootItem,
  type CatalogRaid,
  classesInCatalog,
  filterCatalog,
  groupByBoss,
  parseAllowableClasses,
  slotOfInventoryType,
} from '.';

const item = (id: number, name: string, overrides: Partial<CatalogLootItem> = {}) => ({
  id,
  name,
  icon: 'inv_icon',
  quality: 4,
  itemLevel: 65,
  inventoryType: 1,
  allowableClasses: null,
  ...overrides,
});

// Raids et boss au format des réponses /raids et /bosses de WoW Forever.
const raids: CatalogRaid[] = [
  { id: 1_000_000_002, name: 'Hyjal Summit', sortOrder: 2, maxPlayers: 20 },
  { id: 1_000_000_001, name: 'Barrow Deeps', sortOrder: 1, maxPlayers: 10 },
];

const bosses: CatalogBoss[] = [
  {
    id: 1_000_002_001,
    name: 'Rage Winterchill',
    raidId: 1_000_000_002,
    order: 1,
    loot: [item(1_000_030_861, 'Furious Shackles', { inventoryType: 9 })],
  },
  {
    id: 1_000_001_002,
    name: 'Thraxis',
    raidId: 1_000_000_001,
    order: 2,
    loot: [
      item(1_000_278_600, 'Corrupted Chestguard of the Warden', {
        inventoryType: null,
        allowableClasses: '[3,8,11]',
      }),
      item(1_000_278_601, 'Bone-Étched Bow', { inventoryType: 15 }),
    ],
  },
  {
    id: 1_000_001_001,
    name: 'Chillhowl',
    raidId: 1_000_000_001,
    order: 1,
    loot: [
      item(1_000_278_555, 'Deepscar Knucklebreaker', { inventoryType: 13 }),
      item(1_000_278_555, 'Deepscar Knucklebreaker', { inventoryType: 13 }),
    ],
  },
];

describe('slotOfInventoryType', () => {
  it('maps Blizzard inventory types to catalog slots', () => {
    expect(slotOfInventoryType(1)).toBe('head');
    expect(slotOfInventoryType(20)).toBe('chest');
    expect(slotOfInventoryType(16)).toBe('back');
    expect(slotOfInventoryType(17)).toBe('two_hand');
    expect(slotOfInventoryType(23)).toBe('off_hand');
    expect(slotOfInventoryType(25)).toBe('ranged');
    expect(slotOfInventoryType(28)).toBe('ranged');
  });

  it('files tokens and quest items without a slot under « other »', () => {
    expect(slotOfInventoryType(null)).toBe('other');
    expect(slotOfInventoryType(0)).toBe('other');
    expect(slotOfInventoryType(99)).toBe('other');
  });
});

describe('parseAllowableClasses', () => {
  it('reads the JSON list of Blizzard class ids', () => {
    expect(parseAllowableClasses('[3,8,11]')).toEqual([3, 8, 11]);
  });

  it('treats an empty, missing or unreadable value as « every class »', () => {
    expect(parseAllowableClasses(null)).toBeNull();
    expect(parseAllowableClasses('[]')).toBeNull();
    expect(parseAllowableClasses('warrior')).toBeNull();
    expect(parseAllowableClasses('{"a":1}')).toBeNull();
  });
});

describe('buildCatalog', () => {
  const catalog = buildCatalog(raids, bosses);

  it('orders entries by raid progression, then boss order, then item name', () => {
    expect(catalog.map((e) => [e.raidName, e.bossName, e.item.name])).toEqual([
      ['Barrow Deeps', 'Chillhowl', 'Deepscar Knucklebreaker'],
      ['Barrow Deeps', 'Thraxis', 'Bone-Étched Bow'],
      ['Barrow Deeps', 'Thraxis', 'Corrupted Chestguard of the Warden'],
      ['Hyjal Summit', 'Rage Winterchill', 'Furious Shackles'],
    ]);
  });

  it('lists an item once per boss and keeps its slot and classes', () => {
    expect(catalog.filter((e) => e.item.id === 1_000_278_555)).toHaveLength(1);
    const token = catalog.find((e) => e.item.name.startsWith('Corrupted'));
    expect(token).toMatchObject({ slot: 'other', classIds: [3, 8, 11] });
  });

  it('falls back on the raid name given by the API for an unknown raid', () => {
    const entries = buildCatalog(
      [],
      [{ id: 5, name: 'Onyxia', raidId: 9, raidName: "Onyxia's Lair", loot: [item(7, 'Hide')] }],
    );
    expect(entries[0].raidName).toBe("Onyxia's Lair");
  });
});

describe('filterCatalog', () => {
  const catalog = buildCatalog(raids, bosses);
  const names = (filters: Parameters<typeof filterCatalog>[1]) =>
    filterCatalog(catalog, filters).map((e) => e.item.name);

  it('filters by raid and by boss', () => {
    expect(names({ raidId: 1_000_000_002 })).toEqual(['Furious Shackles']);
    expect(names({ bossId: 1_000_001_002 })).toHaveLength(2);
  });

  it('filters by slot', () => {
    expect(names({ slot: 'ranged' })).toEqual(['Bone-Étched Bow']);
    expect(names({ slot: 'other' })).toEqual(['Corrupted Chestguard of the Warden']);
  });

  it('keeps unrestricted items and the items allowed to the class', () => {
    const warrior = classOf('forever', 1);
    const hunter = classOf('forever', 3);
    expect(names({ playableClass: warrior })).not.toContain('Corrupted Chestguard of the Warden');
    expect(names({ playableClass: hunter })).toContain('Corrupted Chestguard of the Warden');
    expect(names({ playableClass: warrior })).toHaveLength(3);
    expect(names({ playableClass: null })).toHaveLength(4);
  });

  it('applies the weapon and armor proficiencies of the class in its version', () => {
    // WoW Forever (ids Blizzard) : arc (2, 2), plaques (4, 4), épée 1M (2, 7),
    // arme de main gauche (inventoryType 22), cape (16).
    const gear = buildCatalog(
      [],
      [
        {
          id: 1,
          name: 'Boss',
          loot: [
            item(10, 'Bow', { inventoryType: 15, itemClass: 2, itemSubClass: 2 }),
            item(11, 'Plate helm', { inventoryType: 1, itemClass: 4, itemSubClass: 4 }),
            item(12, 'Off-hand sword', { inventoryType: 22, itemClass: 2, itemSubClass: 7 }),
            item(13, 'Cloak', { inventoryType: 16, itemClass: 4, itemSubClass: 1 }),
          ],
        },
      ],
    );
    const usable = (version: string, classId: number) =>
      filterCatalog(gear, { playableClass: classOf(version, classId) }).map((e) => e.item.name);
    expect(usable('forever', 1)).toEqual(['Bow', 'Cloak', 'Off-hand sword', 'Plate helm']);
    expect(usable('forever', 8)).toEqual(['Cloak']);
    // Paladin : épée, mais pas d'ambidextrie ; pas d'arc.
    expect(usable('forever', 2)).toEqual(['Cloak', 'Plate helm']);
    // Voleur WoW Forever : arcs, cuir.
    expect(usable('forever', 4)).toEqual(['Bow', 'Cloak', 'Off-hand sword']);
  });

  it('searches item and boss names, ignoring case and accents', () => {
    expect(names({ search: 'etched' })).toEqual(['Bone-Étched Bow']);
    expect(names({ search: 'WINTERCHILL' })).toEqual(['Furious Shackles']);
    expect(names({ search: '  ' })).toHaveLength(4);
    expect(names({ search: 'nothing like this' })).toEqual([]);
  });

  it('combines the filters', () => {
    expect(names({ raidId: 1_000_000_001, slot: 'one_hand', search: 'deepscar' })).toEqual([
      'Deepscar Knucklebreaker',
    ]);
  });
});

describe('groupByBoss and classesInCatalog', () => {
  const catalog = buildCatalog(raids, bosses);

  it('groups entries by boss in progression order', () => {
    expect(groupByBoss(catalog).map((g) => [g.bossName, g.entries.length])).toEqual([
      ['Chillhowl', 1],
      ['Thraxis', 2],
      ['Rage Winterchill', 1],
    ]);
  });

  it('offers the classes of the version that can use at least one item', () => {
    expect(classesInCatalog(catalog, classesOf('forever')).map((c) => c.id)).toEqual([
      1, 2, 3, 4, 5, 7, 8, 9, 11,
    ]);
    expect(classesInCatalog([], classesOf('forever'))).toEqual([]);
    const plateOnly = buildCatalog(
      [],
      [{ id: 1, name: 'Boss', loot: [item(1, 'Plate', { itemClass: 4, itemSubClass: 4 })] }],
    );
    expect(classesInCatalog(plateOnly, classesOf('forever')).map((c) => c.id)).toEqual([1, 2]);
  });
});
