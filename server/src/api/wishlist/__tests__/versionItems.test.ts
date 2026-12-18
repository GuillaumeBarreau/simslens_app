// Objets proposés par la wishlist selon la version du jeu : Forever passe par
// les emplacements du registre (dont « ranged »), ses jetons de set et les
// maîtrises de ses classes ; Retail garde sa requête historique.

import { getAvailableItems } from '../usecases/getAvailableItems';
import wishlistRepo from '../wishlist.repository';

const { prisma } = require('../../../data');
const repo = require('../wishlist.repository');

afterEach(() => {
  vi.restoreAllMocks();
});

const boss = (name: string, raidName: string) => [{ boss: { name, raidName } }];

function item(id: number, fields: Record<string, unknown> = {}) {
  return {
    id,
    gameVersion: 'forever',
    blizzardId: id - 1_000_000_000,
    name: `Item ${id}`,
    icon: 'inv_misc_questionmark',
    quality: 4,
    itemLevel: 66,
    inventoryType: 10,
    itemClass: 4,
    itemSubClass: 2,
    allowableClasses: null,
    boss_drop: boss('Chillhowl', 'Barrow Deeps'),
    ...fields,
  };
}

const ids = (items: { id: number }[]) => items.map((i) => i.id).sort();

describe('getAvailableItems — routing by game version', () => {
  it('uses the historical Retail query for a Retail extension', async () => {
    const retail = vi.spyOn(wishlistRepo, 'getAvailableItemsForSlot').mockResolvedValue([]);
    const forever = vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([]);

    await getAvailableItems('head', 'Midnight', 'season-01', 2, 'Holy');

    expect(retail).toHaveBeenCalledWith('head', 'Midnight', 'season-01', 2, 'Holy');
    expect(forever).not.toHaveBeenCalled();
  });

  it('uses the Forever slots, inventory types and class tokens for the Forever extension', async () => {
    const forever = vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([]);

    await getAvailableItems('ranged', 'Forever', 'progression', 3);

    expect(forever).toHaveBeenCalledWith({
      gameVersion: 'forever',
      slot: 'ranged',
      inventoryTypes: [15, 25, 26, 28],
      extension: 'Forever',
      season: 'progression',
      className: 'hunter',
      source: 'raid',
    });
  });

  it('returns nothing for a class that does not exist in the version', async () => {
    const forever = vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([]);

    expect(await getAvailableItems('head', 'Forever', 'progression', 6)).toEqual([]);
    expect(forever).not.toHaveBeenCalled();
  });

  it('refuses the ranged slot for Retail', async () => {
    await expect(getAvailableItems('ranged', 'Midnight', 'season-01')).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('getAvailableItems — what a Forever class can use', () => {
  it('keeps only items the class is allowed to use', async () => {
    const cloth = { itemSubClass: 1 };
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_001, { ...cloth, allowableClasses: '[3]' }),
      item(1_000_000_002, { ...cloth, allowableClasses: '[8,11]' }),
      item(1_000_000_003, cloth),
    ]);

    const items = await getAvailableItems('hands', 'Forever', 'progression', 8);

    expect(ids(items)).toEqual([1_000_000_002, 1_000_000_003]);
  });

  it('keeps only the armor the class can wear', async () => {
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_011, { itemSubClass: 1 }), // tissu
      item(1_000_000_012, { itemSubClass: 2 }), // cuir
      item(1_000_000_013, { itemSubClass: 4 }), // plaques
    ]);

    expect(ids(await getAvailableItems('hands', 'Forever', 'progression', 8))).toEqual([
      1_000_000_011,
    ]);
    expect(ids(await getAvailableItems('hands', 'Forever', 'progression', 1))).toEqual([
      1_000_000_011, 1_000_000_012, 1_000_000_013,
    ]);
  });

  it('keeps only the weapons the class can wield', async () => {
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_031, { itemClass: 2, itemSubClass: 1, inventoryType: 17 }), // hache 2M
      item(1_000_000_032, { itemClass: 2, itemSubClass: 10, inventoryType: 17 }), // bâton
      item(1_000_000_033, { itemClass: 2, itemSubClass: 6, inventoryType: 17 }), // arme d'hast
    ]);

    // Prêtre : bâton seulement ; druide (WoW Forever) : bâton et arme d'hast.
    expect(ids(await getAvailableItems('two_hand', 'Forever', 'progression', 5))).toEqual([
      1_000_000_032,
    ]);
    expect(ids(await getAvailableItems('two_hand', 'Forever', 'progression', 11))).toEqual([
      1_000_000_032, 1_000_000_033,
    ]);
  });

  it('only offers an off-hand weapon to dual-wielding classes', async () => {
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_021, { itemClass: 2, itemSubClass: 0, inventoryType: 13 }), // hache 1M
      item(1_000_000_022, { itemClass: 4, itemSubClass: 6, inventoryType: 14 }), // bouclier
    ]);

    expect(ids(await getAvailableItems('off_hand', 'Forever', 'progression', 7))).toEqual([
      1_000_000_022,
    ]);
    expect(ids(await getAvailableItems('off_hand', 'Forever', 'progression', 1))).toEqual([
      1_000_000_021, 1_000_000_022,
    ]);
  });

  it('returns every item of the slot without a class', async () => {
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_041, { itemSubClass: 4, allowableClasses: '[1]' }),
    ]);

    expect(await getAvailableItems('hands', 'Forever', 'progression')).toHaveLength(1);
  });
});

describe('getVersionItemsForSlot', () => {
  const query = {
    gameVersion: 'forever',
    slot: 'head',
    inventoryTypes: [1],
    extension: 'Forever',
    season: 'progression',
  };

  it('only queries items of the requested version and scope', async () => {
    const findMany = vi.spyOn(prisma.items, 'findMany').mockResolvedValue([]);

    await repo.getVersionItemsForSlot({ ...query, className: 'mage' });

    const [drops, tokens] = findMany.mock.calls.map(
      (call) => (call[0] as { where: unknown }).where,
    );
    expect(drops).toMatchObject({
      gameVersion: 'forever',
      inventoryType: { in: [1] },
      boss_drop: { some: { boss: { extension: 'Forever', season: 'progression' } } },
    });
    expect(tokens).toMatchObject({
      gameVersion: 'forever',
      tokens: {
        some: { extension: 'Forever', season: 'progression', slot: 'head', class: 'mage' },
      },
    });
  });

  it('returns drops and tokens with their boss and raid, best item level first', async () => {
    vi.spyOn(prisma.items, 'findMany')
      .mockResolvedValueOnce([item(1_000_000_001, { itemLevel: 60 })])
      .mockResolvedValueOnce([
        item(1_000_000_002, {
          itemLevel: 70,
          inventoryType: null,
          boss_drop: boss('Sonya Darkhallow', 'Barrow Deeps'),
        }),
      ]);

    const items = await repo.getVersionItemsForSlot(query);

    expect(items.map((i: { id: number }) => i.id)).toEqual([1_000_000_002, 1_000_000_001]);
    expect(items[0]).toMatchObject({
      bossName: 'Sonya Darkhallow',
      raidName: 'Barrow Deeps',
      isToken: true,
    });
    expect(items[1]).toMatchObject({ bossName: 'Chillhowl', isToken: false });
    expect(items[0]).not.toHaveProperty('boss_drop', expect.anything());
  });

  it('flags the loot a single source gives to a boss as unconfirmed (SIMS-141)', async () => {
    vi.spyOn(prisma.items, 'findMany')
      .mockResolvedValueOnce([
        item(1_000_278_940, {
          boss_drop: [
            { confirmed: false, boss: { name: "Del'lynar Songwood", raidName: 'Barrow Deeps' } },
          ],
        }),
        item(1_000_278_615, {
          boss_drop: [{ confirmed: true, boss: { name: 'Chillhowl', raidName: 'Barrow Deeps' } }],
        }),
      ])
      .mockResolvedValueOnce([]);

    const items = await repo.getVersionItemsForSlot(query);
    const flags = Object.fromEntries(
      items.map((i: { id: number; unconfirmed: boolean }) => [i.id, i.unconfirmed]),
    );

    expect(flags).toEqual({ 1_000_278_940: true, 1_000_278_615: false });
  });

  it('gives a tier piece the boss of its token, its set and its specs (SIMS-161)', async () => {
    const findMany = vi
      .spyOn(prisma.items, 'findMany')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        item(1_000_280_910, {
          name: 'Greathelm of Glory',
          inventoryType: 1,
          boss_drop: [],
          tokens: [
            {
              tokenItemId: 1_000_279_033,
              setName: 'Battleplate of Glory',
              specs: ['Protection'],
            },
          ],
        }),
      ])
      .mockResolvedValueOnce([
        {
          id: 1_000_279_033,
          name: 'Corrupted Helm of the Harbinger',
          boss_drop: [{ confirmed: true, boss: { name: 'Onyxia', raidName: "Onyxia's Lair" } }],
        },
      ]);

    const [piece] = await repo.getVersionItemsForSlot({ ...query, className: 'warrior' });

    expect(findMany.mock.calls[2][0]).toMatchObject({ where: { id: { in: [1_000_279_033] } } });
    expect(piece).toMatchObject({
      name: 'Greathelm of Glory',
      isToken: true,
      bossName: 'Onyxia',
      raidName: "Onyxia's Lair",
      unconfirmed: false,
      tokenName: 'Corrupted Helm of the Harbinger',
      setName: 'Battleplate of Glory',
      specs: ['Protection'],
    });
    expect(piece).not.toHaveProperty('tokens', expect.anything());
  });

  it('lists an item once even when it is both a drop and a token', async () => {
    const shared = item(1_000_000_009);
    vi.spyOn(prisma.items, 'findMany')
      .mockResolvedValueOnce([shared])
      .mockResolvedValueOnce([shared]);

    expect(await repo.getVersionItemsForSlot(query)).toHaveLength(1);
  });
});

describe('getAvailableItems — item source (SIMS-118)', () => {
  it('asks the repository for the chosen category', async () => {
    const forever = vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([]);

    await getAvailableItems('head', 'Forever', 'progression', 8, null, 'craft');

    expect(forever).toHaveBeenCalledWith(
      expect.objectContaining({ slot: 'head', source: 'craft' }),
    );
  });

  it('reads non-raid items by their source, without any boss', async () => {
    const findMany = vi
      .spyOn(prisma.items, 'findMany')
      .mockResolvedValue([item(1_000_000_010, { source: 'pvp', boss_drop: undefined })]);

    const result = await repo.getVersionItemsForSlot({
      gameVersion: 'forever',
      slot: 'hands',
      inventoryTypes: [10],
      extension: 'Forever',
      season: 'progression',
      source: 'pvp',
    });

    expect(findMany).toHaveBeenCalledTimes(1);
    expect((findMany.mock.calls[0][0] as { where: unknown }).where).toEqual({
      gameVersion: 'forever',
      source: 'pvp',
      inventoryType: { in: [10] },
    });
    expect(ids(result)).toEqual([1_000_000_010]);
  });

  it('still filters a category by what the class can use', async () => {
    vi.spyOn(wishlistRepo, 'getVersionItemsForSlot').mockResolvedValue([
      item(1_000_000_011, { source: 'craft', itemSubClass: 1 }),
      item(1_000_000_012, { source: 'craft', itemSubClass: 4 }),
    ]);

    // Un mage (8) porte le tissu (1), pas les plaques (4).
    const result = await getAvailableItems('hands', 'Forever', 'progression', 8, null, 'craft');

    expect(ids(result)).toEqual([1_000_000_011]);
  });
});

describe('getAvailableItems — item role (SIMS-126)', () => {
  it('returns the role of raid loot and of the other categories', async () => {
    const findMany = vi.spyOn(prisma.items, 'findMany');
    findMany.mockResolvedValueOnce([item(1_000_000_020, { role: 'healer' })]);
    findMany.mockResolvedValueOnce([]);
    const raid = await repo.getVersionItemsForSlot({
      gameVersion: 'forever',
      slot: 'hands',
      inventoryTypes: [10],
      extension: 'Forever',
      season: 'progression',
    });
    expect(raid.map((i: { role?: string }) => i.role)).toEqual(['healer']);

    findMany.mockResolvedValueOnce([item(1_000_000_021, { role: 'tank', source: 'craft' })]);
    const crafted = await repo.getVersionItemsForSlot({
      gameVersion: 'forever',
      slot: 'hands',
      inventoryTypes: [10],
      extension: 'Forever',
      season: 'progression',
      source: 'craft',
    });
    expect(crafted.map((i: { role?: string }) => i.role)).toEqual(['tank']);
  });
});
