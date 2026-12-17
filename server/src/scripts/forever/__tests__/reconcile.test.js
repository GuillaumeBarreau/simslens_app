/**
 * Règles de vérification du butin WoW Forever (lib/reconcile.js) et lecture
 * des infobulles Wowhead (lib/wowheadTooltip.js). Données synthétiques, au
 * format des réponses réelles ; aucun appel réseau.
 */

import { parseMethod } from '../lib/communitySources';
import { MISSING_ICON, reconcile, tokenSlotOf } from '../lib/reconcile';
import { parseTooltip } from '../lib/wowheadTooltip';

const catalog = {
  raids: [
    {
      slug: 'barrow-deeps',
      bosses: [
        { slug: 'chillhowl', wowheadNpcNames: ['Chillhowl'] },
        { slug: 'del-lynar-songwood', wowheadNpcNames: ["Del'lynar Songwood"] },
      ],
    },
  ],
};

const tooltip = (id, overrides = {}) => ({
  id,
  name: `Item ${id}`,
  quality: 4,
  icon: 'inv_icon',
  itemLevel: 65,
  requiredLevel: 60,
  slotName: 'Head',
  inventoryType: 1,
  itemClass: 4,
  itemSubClass: 2,
  classes: [],
  droppedBy: null,
  dropChance: null,
  ...overrides,
});

const run = (tooltips, community = {}) =>
  reconcile({ catalog, tooltips: new Map(tooltips.map((t) => [t.id, t])), community });

const vote = (bossSlug, ...items) => [{ bossSlug, items }];

describe('reconcile', () => {
  it('keeps an item that Wowhead drops from a catalog boss', () => {
    const result = run([tooltip(1, { droppedBy: 'Chillhowl', dropChance: 12.5 })]);
    expect(result.drops).toEqual([
      expect.objectContaining({
        boss: 'chillhowl',
        blizzardItemId: 1,
        confidence: 'wowhead',
        dropChance: 12.5,
      }),
    ]);
    expect(result.items.map((i) => i.blizzardId)).toEqual([1]);
  });

  it('keeps an item placed under the same boss by two community sources', () => {
    const item = { id: 2, name: 'Item 2' };
    const result = run([tooltip(2)], {
      'barrow-deeps': {
        coachcarry: vote('chillhowl', item),
        // Les sources n'écrivent pas les slugs pareil.
        wowtbc: vote('chillhowl', item),
      },
    });
    expect(result.drops[0]).toMatchObject({
      confidence: 'community',
      corroboratedBy: ['coachcarry', 'wowtbc'],
    });
  });

  it('matches the boss slugs of the sources loosely', () => {
    const item = { id: 3, name: 'Item 3' };
    const result = run([tooltip(3)], {
      'barrow-deeps': {
        coachcarry: vote('dellynar-songwood', item),
        lootguard: vote('del-lynar-songwood', item),
      },
    });
    expect(result.drops[0]).toMatchObject({ boss: 'del-lynar-songwood' });
    expect(result.unknownCommunityBosses).toEqual([]);
  });

  it('publishes an item backed by a single source as unconfirmed (SIMS-141)', () => {
    const result = run([tooltip(4)], {
      'barrow-deeps': { coachcarry: vote('chillhowl', { id: 4, name: 'Item 4' }) },
    });
    expect(result.drops).toEqual([
      expect.objectContaining({
        boss: 'chillhowl',
        blizzardItemId: 4,
        confidence: 'unconfirmed',
        wowheadDroppedBy: null,
        corroboratedBy: ['coachcarry'],
      }),
    ]);
    expect(result.items.map((i) => i.blizzardId)).toEqual([4]);
    expect(result.pending).toEqual([]);
  });

  it('confirms the item as soon as a second source or Wowhead agrees', () => {
    const item = { id: 4, name: 'Item 4' };
    const twoSources = run([tooltip(4)], {
      'barrow-deeps': { coachcarry: vote('chillhowl', item), method: vote('chillhowl', item) },
    });
    expect(twoSources.drops[0].confidence).toBe('community');
    const wowhead = run([tooltip(4, { droppedBy: 'Chillhowl' })], {
      'barrow-deeps': { coachcarry: vote('chillhowl', item) },
    });
    expect(wowhead.drops[0].confidence).toBe('wowhead');
  });

  it('never publishes as unconfirmed an item Wowhead gives to another boss', () => {
    const result = run([tooltip(4, { droppedBy: "Del'lynar Songwood" })], {
      'barrow-deeps': { coachcarry: vote('chillhowl', { id: 4, name: 'Item 4' }) },
    });
    expect(result.drops).toEqual([]);
    expect(result.conflicts).toEqual([
      expect.objectContaining({ reason: 'community-disagrees-with-wowhead' }),
    ]);
  });

  it('sets aside an item the sources place under different bosses', () => {
    const result = run([tooltip(5)], {
      'barrow-deeps': {
        coachcarry: vote('chillhowl', { id: 5, name: 'Item 5' }),
        lootguard: vote('del-lynar-songwood', { id: 5, name: 'Item 5' }),
      },
    });
    expect(result.drops).toEqual([]);
    expect(result.pending[0]).toMatchObject({ reason: 'sources-disagree' });
  });

  it('excludes an item when a source contradicts Wowhead', () => {
    const result = run([tooltip(6, { droppedBy: 'Chillhowl' })], {
      'barrow-deeps': { lootguard: vote('del-lynar-songwood', { id: 6, name: 'Item 6' }) },
    });
    expect(result.drops).toEqual([]);
    expect(result.conflicts[0]).toMatchObject({ reason: 'community-disagrees-with-wowhead' });
  });

  it('excludes an item that Wowhead drops from something else than a catalog boss', () => {
    const result = run([tooltip(7, { droppedBy: 'Barrow Ghoul' })], {
      'barrow-deeps': {
        coachcarry: vote('chillhowl', { id: 7, name: 'Item 7' }),
        lootguard: vote('chillhowl', { id: 7, name: 'Item 7' }),
      },
    });
    expect(result.drops).toEqual([]);
    expect(result.conflicts[0]).toMatchObject({
      reason: 'wowhead-drop-source-is-not-a-catalog-boss',
    });
  });

  it('does not read the "unknown" section of a source as a contradiction (SIMS-117)', () => {
    const result = run([tooltip(20, { droppedBy: 'Chillhowl' })], {
      'barrow-deeps': {
        wowtbc: vote('unknown', { id: 20, name: 'Item 20' }),
        coachcarry: vote('chillhowl', { id: 20, name: 'Item 20' }),
      },
    });
    expect(result.conflicts).toEqual([]);
    expect(result.drops).toEqual([
      expect.objectContaining({
        boss: 'chillhowl',
        blizzardItemId: 20,
        confidence: 'wowhead',
        corroboratedBy: ['coachcarry'],
      }),
    ]);
  });

  it('still rejects an item when a source names another boss than Wowhead', () => {
    const result = run([tooltip(21, { droppedBy: 'Chillhowl' })], {
      'barrow-deeps': {
        wowtbc: vote('unknown', { id: 21, name: 'Item 21' }),
        coachcarry: vote('del-lynar-songwood', { id: 21, name: 'Item 21' }),
      },
    });
    expect(result.drops).toEqual([]);
    expect(result.conflicts).toEqual([
      expect.objectContaining({ blizzardItemId: 21, reason: 'community-disagrees-with-wowhead' }),
    ]);
  });

  it('never publishes an item that only "unknown" sections list', () => {
    const item = { id: 22, name: 'Item 22' };
    const result = run([tooltip(22)], {
      'barrow-deeps': { wowtbc: vote('unknown', item), coachcarry: vote('unknown', item) },
    });
    expect(result.drops).toEqual([]);
    expect(result.pending).toEqual([
      expect.objectContaining({ blizzardItemId: 22, reason: 'no-boss-named' }),
    ]);
  });

  it('does not count an "unknown" section as a second source', () => {
    const item = { id: 23, name: 'Item 23' };
    const result = run([tooltip(23)], {
      'barrow-deeps': { wowtbc: vote('unknown', item), coachcarry: vote('chillhowl', item) },
    });
    expect(result.drops).toEqual([
      expect.objectContaining({
        blizzardItemId: 23,
        confidence: 'unconfirmed',
        corroboratedBy: ['coachcarry'],
      }),
    ]);
  });

  describe('trash loot (SIMS-139)', () => {
    const withTrash = {
      raids: [{ ...catalog.raids[0], trash: { id: 1000001999, slug: 'trash', name: 'Trash' } }],
    };
    const runTrash = (tooltips, community) =>
      reconcile({
        catalog: withTrash,
        tooltips: new Map(tooltips.map((t) => [t.id, t])),
        community,
      });
    const item = { id: 30, name: 'Item 30' };

    it('publishes under the trash entry an item two sources file under trash', () => {
      const result = runTrash([tooltip(30)], {
        'barrow-deeps': { coachcarry: vote('trash', item), method: vote('trash', item) },
      });
      expect(result.drops).toEqual([
        expect.objectContaining({
          raid: 'barrow-deeps',
          boss: 'trash',
          blizzardItemId: 30,
          confidence: 'community',
          corroboratedBy: ['coachcarry', 'method'],
        }),
      ]);
      expect(result.unknownCommunityBosses).toEqual([]);
    });

    it('publishes a trash item cited by a single source as unconfirmed (SIMS-141)', () => {
      const result = runTrash([tooltip(30)], {
        'barrow-deeps': { method: vote('trash', item) },
      });
      expect(result.drops).toEqual([
        expect.objectContaining({ boss: 'trash', blizzardItemId: 30, confidence: 'unconfirmed' }),
      ]);
    });

    it('sets aside an item one source files under trash and another under a boss', () => {
      const result = runTrash([tooltip(30)], {
        'barrow-deeps': { coachcarry: vote('trash', item), method: vote('chillhowl', item) },
      });
      expect(result.drops).toEqual([]);
      expect(result.pending).toEqual([
        expect.objectContaining({ blizzardItemId: 30, reason: 'sources-disagree' }),
      ]);
    });

    it('leaves a raid without trash entry as before: trash is not a boss', () => {
      const result = run([tooltip(30)], {
        'barrow-deeps': { coachcarry: vote('trash', item), method: vote('trash', item) },
      });
      expect(result.drops).toEqual([]);
      expect(result.pending).toEqual([
        expect.objectContaining({ blizzardItemId: 30, reason: 'not-a-boss-drop' }),
      ]);
    });
  });

  it('never keeps an id unknown to Wowhead Forever, even with several sources', () => {
    const classicHelm = { id: 16_900, name: 'Stormrage Cover' };
    const result = run([], {
      'barrow-deeps': {
        coachcarry: vote('chillhowl', classicHelm),
        lootguard: vote('chillhowl', classicHelm),
      },
    });
    expect(result.drops).toEqual([]);
    expect(result.pending[0]).toMatchObject({
      blizzardItemId: 16_900,
      reason: 'unknown-on-wowhead-forever',
    });
  });

  it('resolves a source item given by name only when the name is unique on Wowhead', () => {
    const result = run([tooltip(8, { name: 'Unique Name' }), tooltip(9, { name: 'Twin' })], {
      'barrow-deeps': {
        coachcarry: vote(
          'chillhowl',
          { id: null, name: 'Unique Name' },
          { id: null, name: 'Nope' },
        ),
        lootguard: vote('chillhowl', { id: 8, name: 'Unique Name' }),
      },
    });
    expect(result.drops.map((d) => d.blizzardItemId)).toEqual([8]);
    expect(result.pending).toEqual([
      expect.objectContaining({ name: 'Nope', reason: 'name-not-found-on-wowhead' }),
    ]);
  });

  it('reports a name that differs from the tooltip and keeps the tooltip name', () => {
    const result = run([tooltip(10, { droppedBy: 'Chillhowl', name: 'Real Name' })], {
      'barrow-deeps': { wowtbc: vote('chillhowl', { id: 10, name: 'Typo Name' }) },
    });
    expect(result.drops[0].name).toBe('Real Name');
    expect(result.nameMismatches).toEqual([
      { id: 10, source: 'wowtbc', sourceName: 'Typo Name', wowheadName: 'Real Name' },
    ]);
  });

  it('uses the game question mark icon, flagged, when Wowhead has none', () => {
    const result = run([tooltip(11, { droppedBy: 'Chillhowl', icon: '' })]);
    expect(result.items[0]).toMatchObject({ icon: MISSING_ICON, iconMissingOnWowhead: true });
  });
});

describe('tokenSlotOf', () => {
  it('reads the slot of a Forever tier token restricted to classes', () => {
    const token = tooltip(1, {
      name: 'Corrupted Helm of the Warden',
      inventoryType: null,
      classes: [3, 8, 11],
    });
    expect(tokenSlotOf(token)).toBe('head');
    expect(tokenSlotOf({ ...token, name: 'Corrupted Legguards of the Harbinger' })).toBe('legs');
    expect(tokenSlotOf({ ...token, name: 'Corrupted Gloves of the Sentinel' })).toBe('hands');
    expect(tokenSlotOf({ ...token, name: 'Corrupted Leggings of the Warden' })).toBe('legs');
  });

  it('ignores equipable items, unrestricted items and other names', () => {
    expect(tokenSlotOf(tooltip(1, { name: 'Corrupted Helm of the Warden' }))).toBeNull();
    expect(
      tokenSlotOf(tooltip(1, { name: 'Corrupted Helm of the Warden', inventoryType: null })),
    ).toBeNull();
    expect(
      tokenSlotOf(tooltip(1, { name: 'Head of Onyxia', inventoryType: null, classes: [1] })),
    ).toBeNull();
  });
});

describe('parseTooltip', () => {
  // Extrait au format de nether.wowhead.com/forever/tooltip/item/<id>.
  const html = (slot, scstart, extra = '') =>
    `<table><tr><td><b class="q4">X</b><br>Item Level <!--ilvl-->65<br>Binds when picked up` +
    `<table width="100%"><tr><td>${slot}</td><th>${scstart}Plate</th></tr></table>` +
    `Requires Level 60${extra}</td></tr></table>`;

  it('reads item level, required level, slot and Blizzard class/subclass', () => {
    const parsed = parseTooltip(278_607, {
      name: 'Auroral Epaulets',
      quality: 4,
      icon: 'inv_shoulder_05',
      tooltip: html(
        'Shoulder',
        '<!--scstart4:4-->',
        '<div class="whtt-droppedby">Dropped by: Chillhowl</div>' +
          '<div class="whtt-dropchance">Drop Chance: 8.33%</div>',
      ),
    });
    expect(parsed).toMatchObject({
      id: 278_607,
      name: 'Auroral Epaulets',
      itemLevel: 65,
      requiredLevel: 60,
      slotName: 'Shoulder',
      inventoryType: 3,
      itemClass: 4,
      itemSubClass: 4,
      droppedBy: 'Chillhowl',
      dropChance: 8.33,
    });
  });

  it('tells shields, bows and guns apart', () => {
    const shield = parseTooltip(1, {
      name: 'S',
      quality: 4,
      icon: 'i',
      tooltip: html('Off Hand', '<!--scstart4:6-->'),
    });
    const bow = parseTooltip(2, {
      name: 'B',
      quality: 4,
      icon: 'i',
      tooltip: html('Ranged', '<!--scstart2:2-->'),
    });
    const gun = parseTooltip(3, {
      name: 'G',
      quality: 4,
      icon: 'i',
      tooltip: html('Ranged', '<!--scstart2:3-->'),
    });
    expect([shield.inventoryType, bow.inventoryType, gun.inventoryType]).toEqual([14, 15, 26]);
  });

  it('reads the allowed classes and decodes HTML entities', () => {
    const parsed = parseTooltip(4, {
      name: 'Rootbinder&#039;s Boots',
      quality: 4,
      icon: 'i',
      tooltip:
        '<div>Classes: <a href="/forever/class=3/hunter" class="c3">Hunter</a>, ' +
        '<a href="/forever/class=11/druid" class="c11">Druid</a></div>',
    });
    expect(parsed.name).toBe("Rootbinder's Boots");
    expect(parsed.classes).toEqual([3, 11]);
    expect(parsed.inventoryType).toBeNull();
    expect(parsed.droppedBy).toBeNull();
  });
});

describe('parseMethod (SIMS-139)', () => {
  const table = (label, rows) =>
    `<table class="table" aria-labelledby="forever-raid-loot-${label}-heading" data-forever-loot-table><tbody>${rows
      .map(
        ([id, name]) =>
          `<tr><td><a href="https://www.wowhead.com/forever/item=${id}" target="_blank" rel="noopener">${name}</a></td><td>Neck</td></tr>`,
      )
      .join('')}</tbody></table>`;
  const html = [
    table('hyjal-summit-1-bandalar', [[1, 'Other raid']]),
    table('the-barrow-deeps-1-dellynar-songwood', [[278975, 'Inverted Stopwatch']]),
    table('the-barrow-deeps-1-umbrinoth', [[278913, 'Umbrinoth&#039;s Heart']]),
    table('the-barrow-deeps-1-trash', [
      [279511, 'Rootsilk Cuffs'],
      [279512, 'Ring of Feral Hunger'],
    ]),
  ].join('\n');

  it('reads the tables of the raid named by the URL fragment, trash included', () => {
    expect(parseMethod(html, 'https://www.method.gg/loot#the-barrow-deeps')).toEqual([
      { bossSlug: 'dellynar-songwood', items: [{ id: 278975, name: 'Inverted Stopwatch' }] },
      { bossSlug: 'umbrinoth', items: [{ id: 278913, name: "Umbrinoth's Heart" }] },
      {
        bossSlug: 'trash',
        items: [
          { id: 279511, name: 'Rootsilk Cuffs' },
          { id: 279512, name: 'Ring of Feral Hunger' },
        ],
      },
    ]);
  });

  it('reads nothing for a raid the page does not have, and refuses a URL without raid', () => {
    expect(parseMethod(html, 'https://www.method.gg/loot#onyxias-lair')).toEqual([]);
    expect(() => parseMethod(html, 'https://www.method.gg/loot')).toThrow(/fragment/);
  });
});
