/**
 * Intégrité des données WoW Forever versionnées (server/src/scripts/data/forever).
 *
 * Ces fichiers sont produits par buildForeverData.js puis relus : ces tests
 * vérifient leur cohérence interne (relations raid → boss → objet, plages
 * d'ids réservées, champs obligatoires), pas leur exactitude par rapport au
 * jeu, qui relève de la vérification documentée dans
 * docs/game-versions/forever-data-report.md.
 */

import fs from 'node:fs';
import path from 'node:path';

import { getGameVersion, toInternalItemId } from '../../../shared/gameVersions';
import catalog from '../../data/forever/catalog.json';
import drops from '../../data/forever/drops.json';
import items from '../../data/forever/items.json';
import pending from '../../data/forever/pending.json';
import specs from '../../data/forever/specializations.json';
import { lootSectionsOf, TRASH_SLUG } from '../lib/catalog';

const RESERVED = 1_000_000_000;
const REPORT = path.join(__dirname, '../../../../../docs/game-versions/forever-data-report.md');
const forever = getGameVersion('forever');

describe('catalog.json', () => {
  it('declares the Forever scope of the registry', () => {
    expect(catalog.gameVersion).toBe('forever');
    expect(catalog.scope).toEqual(forever.defaultScope);
  });

  it('gives every raid and boss a unique id in the reserved range, following the id scheme', () => {
    const raidIds = new Set();
    const bossIds = new Set();
    catalog.raids.forEach((raid) => {
      expect(raid.id).toBeGreaterThan(RESERVED);
      expect(raidIds.has(raid.id)).toBe(false);
      raidIds.add(raid.id);
      const raidNumber = raid.id - RESERVED;
      raid.bosses.forEach((boss, index) => {
        expect(boss.id).toBe(RESERVED + raidNumber * 1000 + index + 1);
        expect(bossIds.has(boss.id)).toBe(false);
        bossIds.add(boss.id);
      });
    });
  });

  it('lists the three raids open on 2026-12-09 in progression order', () => {
    // Barrow Deeps : 8 boss à l'ouverture, plus Umbrinoth, boss caché découvert le 2026-12-15.
    expect(catalog.raids.map((r) => [r.slug, r.maxPlayers, r.bosses.length])).toEqual([
      ['barrow-deeps', 10, 9],
      ['hyjal-summit', 20, 13],
      ['onyxias-lair', 40, 1],
    ]);
    const orders = catalog.raids.map((r) => r.sortOrder);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
    catalog.raids.forEach((raid) => {
      expect(['released', 'upcoming']).toContain(raid.status);
      expect(Number.isNaN(Date.parse(raid.releasedAt))).toBe(false);
      expect(Object.keys(raid.sources).length).toBeGreaterThan(0);
    });
  });

  it('gives the trash entry of a raid a fixed id outside the boss numbering (SIMS-139)', () => {
    const bossIds = new Set(catalog.raids.flatMap((raid) => raid.bosses.map((boss) => boss.id)));
    const trashIds = catalog.raids.filter((raid) => raid.trash).map((raid) => raid.trash.id);
    expect(trashIds.length).toBeGreaterThan(0);
    expect(new Set(trashIds).size).toBe(trashIds.length);
    catalog.raids
      .filter((raid) => raid.trash)
      .forEach((raid) => {
        expect(raid.trash).toEqual({
          id: RESERVED + (raid.id - RESERVED) * 1000 + 999,
          slug: TRASH_SLUG,
          name: 'Trash',
        });
        expect(bossIds.has(raid.trash.id)).toBe(false);
        expect(raid.bosses.some((boss) => boss.slug === TRASH_SLUG)).toBe(false);
      });
  });

  it('names at least one Wowhead NPC per boss and unique slugs per raid', () => {
    catalog.raids.forEach((raid) => {
      const slugs = raid.bosses.map((b) => b.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      raid.bosses.forEach((boss) => expect(boss.wowheadNpcNames.length).toBeGreaterThan(0));
    });
  });
});

describe('items.json', () => {
  it('has unique Blizzard ids whose internal ids stay in the reserved range', () => {
    const ids = items.map((i) => i.blizzardId);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => {
      expect(Number.isInteger(id) && id > 0 && id < RESERVED).toBe(true);
      expect(toInternalItemId('forever', id)).toBe(RESERVED + id);
    });
  });

  it('gives every item a name, a quality, an icon and an item level', () => {
    items.forEach((item) => {
      expect(item.name.trim()).not.toBe('');
      expect(item.quality).toBeGreaterThanOrEqual(0);
      // Certains noms d'icône portent des tirets (jewelcrafting_cut-standart-gem_color1).
      expect(item.icon).toMatch(/^[a-z0-9_-]+$/);
      expect(item.itemLevel).toBeGreaterThan(0);
      expect(Array.isArray(item.allowableClasses)).toBe(true);
    });
  });

  it('only uses inventory types that the wishlist slots know', () => {
    const known = new Set(Object.values(forever.slotInventoryTypes).flat());
    // 20 (robe) est accepté par la wishlist même si l'infobulle donne 5.
    items
      .filter((i) => i.inventoryType != null)
      .forEach((i) => expect(known.has(i.inventoryType)).toBe(true));
  });

  it('describes tier tokens with a slot and Forever classes only', () => {
    const tokens = items.filter((i) => i.tokenSlot);
    expect(tokens.length).toBeGreaterThan(0);
    const foreverClassIds = new Set(specs.classes.map((c) => c.id));
    tokens.forEach((token) => {
      expect(token.name).toMatch(/^Corrupted \w+ of the (Warden|Sentinel|Harbinger)$/);
      expect(Object.keys(forever.slotInventoryTypes)).toContain(token.tokenSlot);
      expect(token.allowableClasses.length).toBeGreaterThan(0);
      token.allowableClasses.forEach((id) => expect(foreverClassIds.has(id)).toBe(true));
    });
  });

  it('gives a slot to every tier token, whatever the name of its piece (SIMS-117)', () => {
    items
      .filter((i) => /^Corrupted \w+ of the (Warden|Sentinel|Harbinger)$/.test(i.name))
      .forEach((i) => expect(i.tokenSlot, i.name).toEqual(expect.any(String)));
  });

  it('flags the items Wowhead has no icon for, instead of inventing one', () => {
    items
      .filter((i) => i.iconMissingOnWowhead)
      .forEach((i) => expect(i.icon).toBe('inv_misc_questionmark'));
  });
});

describe('drops.json', () => {
  // Rencontres et entrée « trash » de chaque raid.
  const bossKeys = new Set(
    catalog.raids.flatMap((raid) =>
      lootSectionsOf(raid).map((boss) => `${raid.slug}/${boss.slug}`),
    ),
  );
  const itemIds = new Set(items.map((i) => i.blizzardId));

  it('links every drop to a catalog boss and to a known item', () => {
    drops.forEach((drop) => {
      expect(bossKeys.has(`${drop.raid}/${drop.boss}`)).toBe(true);
      expect(itemIds.has(drop.blizzardItemId)).toBe(true);
    });
  });

  it('has no duplicate (boss, item) pair and no item without a drop', () => {
    const pairs = drops.map((d) => `${d.raid}/${d.boss}/${d.blizzardItemId}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    const dropped = new Set(drops.map((d) => d.blizzardItemId));
    items.forEach((item) => expect(dropped.has(item.blizzardId)).toBe(true));
  });

  it('keeps drops confirmed by Wowhead or by two agreeing sources, and flags the others', () => {
    drops.forEach((drop) => {
      expect(['wowhead', 'community', 'unconfirmed']).toContain(drop.confidence);
      if (drop.confidence === 'community') {
        expect(drop.wowheadDroppedBy).toBeNull();
        expect(drop.corroboratedBy.length).toBeGreaterThanOrEqual(2);
      } else if (drop.confidence === 'unconfirmed') {
        // Une seule source, sans « Dropped by » : publié « en attente de confirmation » (SIMS-141).
        expect(drop.wowheadDroppedBy).toBeNull();
        expect(drop.corroboratedBy).toHaveLength(1);
      } else {
        expect(drop.wowheadDroppedBy).toEqual(expect.any(String));
      }
    });
  });

  it('publishes as unconfirmed the loot a single source gives to a boss (SIMS-141)', () => {
    const circlet = drops.find((drop) => drop.blizzardItemId === 278940);
    expect(circlet).toMatchObject({
      name: 'Circlet of Preserved Moments',
      boss: 'del-lynar-songwood',
      confidence: 'unconfirmed',
    });
  });

  it('proves trash loot by its sources, never by a boss of Wowhead (SIMS-139)', () => {
    const trash = drops.filter((drop) => drop.boss === TRASH_SLUG);
    expect(trash.length).toBeGreaterThan(0);
    trash.forEach((drop) => {
      // Jamais par un « Dropped by » de boss ; une seule source : non confirmé.
      expect(drop.wowheadDroppedBy).toBeNull();
      expect(drop.confidence).toBe(drop.corroboratedBy.length >= 2 ? 'community' : 'unconfirmed');
    });
    expect(trash.some((drop) => drop.confidence === 'community')).toBe(true);
  });

  it('gives the hidden boss Umbrinoth its own loot', () => {
    const loot = drops.filter((d) => d.raid === 'barrow-deeps' && d.boss === 'umbrinoth');
    expect(loot.map((d) => d.name)).toContain("Umbrinoth's Heart");
  });

  it('uses the item name of the Wowhead tooltip', () => {
    const names = new Map(items.map((i) => [i.blizzardId, i.name]));
    drops.forEach((drop) => expect(drop.name).toBe(names.get(drop.blizzardItemId)));
  });

  it('documents in the data report every boss left without proven loot', () => {
    // Aucun objet n'est inventé : un boss dont aucun objet ne passe les règles
    // reste sans butin, et le rapport le dit.
    const report = fs.readFileSync(REPORT, 'utf8').replace(/\r\n/g, '\n');
    const withLoot = new Set(drops.map((d) => `${d.raid}/${d.boss}`));
    const lootless = catalog.raids.flatMap((raid) =>
      lootSectionsOf(raid).filter((boss) => !withLoot.has(`${raid.slug}/${boss.slug}`)),
    );
    lootless.forEach((boss) =>
      expect(report).toContain(`### ${boss.name}\n\nAucun objet prouvé à ce jour.`),
    );
    expect(withLoot.size + lootless.length).toBe(bossKeys.size);
  });
});

describe('pending.json', () => {
  it('keeps pending items out of the published items, each with a reason', () => {
    const published = new Set(items.map((i) => i.blizzardId));
    pending.forEach((entry) => {
      expect(entry.reason).toEqual(expect.any(String));
      if (entry.blizzardItemId != null) {
        expect(published.has(entry.blizzardItemId)).toBe(false);
      }
    });
  });
});

describe('specializations.json', () => {
  it('lists 27 specializations over the 9 Forever classes, with a role', () => {
    expect(specs.classes).toHaveLength(9);
    expect(specs.specializations).toHaveLength(27);
    const ids = specs.specializations.map((s) => s.blizzardSpecId);
    expect(new Set(ids).size).toBe(ids.length);
    specs.specializations.forEach((spec) => {
      expect(spec.name.trim()).not.toBe('');
      expect(['tank', 'healer', 'melee', 'ranged']).toContain(spec.role);
    });
  });
});

describe('gear.jsonl (équipement hors raid)', () => {
  const gear = fs
    .readFileSync(path.join(__dirname, '../../data/forever/gear.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  it('has unique Blizzard ids in the reserved range, none of them raid loot', () => {
    const ids = gear.map((i) => i.blizzardId);
    const raidIds = new Set(items.map((i) => i.blizzardId));
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => {
      expect(Number.isInteger(id) && id > 0 && id < RESERVED).toBe(true);
      expect(raidIds.has(id)).toBe(false);
    });
  });

  it('gives every item a proven source and the fields the wishlist shows', () => {
    const known = new Set(Object.values(forever.slotInventoryTypes).flat());
    gear.forEach((item) => {
      expect(['craft', 'pvp', 'other']).toContain(item.source);
      expect(item.name.trim()).not.toBe('');
      // Certains noms d'icône portent des tirets (trade_archaeology_carved-…).
      expect(item.icon).toMatch(/^[a-z0-9_-]+$/i);
      // Rare ou mieux : ni commun ni inhabituel (vert), SIMS-145.
      expect(item.quality).toBeGreaterThanOrEqual(3);
      expect(item.itemLevel).toBeGreaterThanOrEqual(55);
      expect(known.has(item.inventoryType)).toBe(true);
      expect(Array.isArray(item.allowableClasses)).toBe(true);
    });
  });

  it('names the profession of a crafted item and the rank of a PvP item', () => {
    gear.forEach((item) => {
      if (item.source === 'craft') expect(item.profession).toBeTruthy();
      if (item.source === 'pvp') expect(item.requiredRank).toBeGreaterThan(0);
    });
  });

  it('never goes above the item level of the verified raid loot', () => {
    const max = Math.max(...items.map((i) => i.itemLevel));
    gear.forEach((item) => expect(item.itemLevel).toBeLessThanOrEqual(max));
  });
});

describe('item roles (SIMS-126)', () => {
  const ROLES = ['tank', 'healer', 'dps', null];
  const raidRoles = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/forever/raid-roles.json'), 'utf8'),
  );
  const gear = fs
    .readFileSync(path.join(__dirname, '../../data/forever/gear.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  it('gives every raid item a role, or none for an item without stats', () => {
    expect(Object.keys(raidRoles).map(Number).sort()).toEqual(
      items.map((i) => i.blizzardId).sort(),
    );
    Object.values(raidRoles).forEach((role) => expect(ROLES).toContain(role));
    // Les jetons de set n'ont pas de statistique : pas de rôle.
    items.filter((i) => i.tokenSlot).forEach((i) => expect(raidRoles[i.blizzardId]).toBeNull());
  });

  it('gives every other item a known role or none, and finds the three roles', () => {
    gear.forEach((item) => expect(ROLES).toContain(item.role));
    for (const role of ['tank', 'healer', 'dps']) {
      expect(gear.some((item) => item.role === role)).toBe(true);
      expect(Object.values(raidRoles)).toContain(role);
    }
  });
});
