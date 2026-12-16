import { buildGear, sourceOf, toCandidate } from '../lib/gearSources';
import { parseTooltip } from '../lib/wowheadTooltip';

// Ligne au format de /data/wow/search/item (namespace static-forever-eu).
const row = (id, name, fields = {}) => ({
  id,
  name: { en_US: name },
  quality: { type: 'EPIC' },
  level: 65,
  required_level: 60,
  is_equippable: true,
  inventory_type: { type: 'HEAD' },
  item_class: { id: 4 },
  item_subclass: { id: 1 },
  ...fields,
});

const tooltip = (id, name, fields = {}) => ({
  id,
  name,
  icon: 'inv_helmet_01',
  classes: [],
  requiredRank: null,
  droppedBy: null,
  ...fields,
});

describe('toCandidate', () => {
  it('maps a Blizzard search row to the item fields of the wishlist', () => {
    expect(toCandidate(row(100, 'Crown', { inventory_type: { type: 'RANGEDRIGHT' } }))).toEqual({
      blizzardId: 100,
      name: 'Crown',
      quality: 4,
      itemLevel: 65,
      requiredLevel: 60,
      inventoryType: 26,
      itemClass: 4,
      itemSubClass: 1,
    });
  });

  it('leaves out what has no place in a wishlist', () => {
    expect(toCandidate(row(1, 'Grey', { quality: { type: 'POOR' } }))).toBeNull();
    expect(toCandidate(row(2, 'White', { quality: { type: 'COMMON' } }))).toBeNull();
    expect(toCandidate(row(3, 'Shirt', { inventory_type: { type: 'BODY' } }))).toBeNull();
    expect(toCandidate(row(4, 'Tabard', { inventory_type: { type: 'TABARD' } }))).toBeNull();
    expect(toCandidate(row(5, 'Bag', { is_equippable: false }))).toBeNull();
    expect(toCandidate(row(6, "Tigole's Boomstick (TEST)"))).toBeNull();
    expect(toCandidate(row(7, 'Monster - Sword, Horde'))).toBeNull();
    expect(toCandidate(row(9, 'Template Item'))).toBeNull();
  });

  it('keeps an item without required level', () => {
    expect(toCandidate(row(8, 'Quest Ring', { required_level: 0 }))?.requiredLevel).toBeNull();
  });
});

describe('sourceOf', () => {
  it('ranks the proofs: recipe, then PvP rank, else other', () => {
    expect(sourceOf({ crafted: true, tooltip: { requiredRank: 14 } })).toBe('craft');
    expect(sourceOf({ crafted: false, tooltip: { requiredRank: 14 } })).toBe('pvp');
    // « Dropped by » ne prouve rien ici : il cite surtout des boss d'anciens raids.
    expect(sourceOf({ crafted: false, tooltip: { droppedBy: 'Some Boss' } })).toBe('other');
    expect(sourceOf({ crafted: false, tooltip: {} })).toBe('other');
  });
});

describe('buildGear', () => {
  const rows = [
    row(30, 'Crafted Helm'),
    row(10, 'Raid Helm'),
    row(20, 'Premier Helm'),
    row(40, 'Unknown Helm'),
    row(50, 'Dungeon Helm'),
    row(60, 'Quest Helm'),
    row(70, 'Unreleased Helm', { level: 92 }),
  ];
  const tooltips = new Map([
    [30, tooltip(30, 'Crafted Helm')],
    [20, tooltip(20, 'Premier Helm', { requiredRank: 14, classes: [1] })],
    [50, tooltip(50, 'Dungeon Helm (renamed)', { droppedBy: 'Dungeon Boss' })],
    [60, tooltip(60, 'Quest Helm', { icon: null })],
  ]);
  const gear = buildGear({
    rows,
    craftedBy: new Map([[30, 'Blacksmithing']]),
    tooltips,
    raidItemIds: new Set([10]),
    maxItemLevel: 75,
  });

  it('gives each item its source, sorted by id, without the raid loot', () => {
    expect(gear.items.map((i) => [i.blizzardId, i.source])).toEqual([
      [20, 'pvp'],
      [30, 'craft'],
      [50, 'other'],
      [60, 'other'],
    ]);
    expect(gear.bySource).toEqual({ raid: 0, craft: 1, pvp: 1, other: 2 });
  });

  it('keeps the profession, the rank and the allowed classes', () => {
    expect(gear.items[0]).toMatchObject({ requiredRank: 14, allowableClasses: [1] });
    expect(gear.items[1]).toMatchObject({ profession: 'Blacksmithing', icon: 'inv_helmet_01' });
  });

  it('leaves out an item above the verified raid loot, without asking Wowhead', () => {
    expect(gear.aboveContent).toBe(1);
    expect(gear.items.some((i) => i.blizzardId === 70)).toBe(false);
    expect(gear.unknownOnWowhead).not.toContain(70);
  });

  it('falls back to the « ? » icon when Wowhead gives none, and reports it', () => {
    expect(gear.items.find((i) => i.blizzardId === 60)?.icon).toBe('inv_misc_questionmark');
    expect(gear.missingIcons).toEqual([60]);
  });

  it('sets aside an item Wowhead Forever does not know, and reports name differences', () => {
    expect(gear.unknownOnWowhead).toEqual([40]);
    expect(gear.nameMismatches).toEqual([
      { blizzardId: 50, blizzard: 'Dungeon Helm', wowhead: 'Dungeon Helm (renamed)' },
    ]);
  });
});

describe('parseTooltip — PvP rank and required level', () => {
  it('reads the rank a PvP item requires', () => {
    const html =
      '<table><tr><td>Requires Level <!--rlvl-->60<br>Requires Grand Marshal / High Warlord (Rank 14)<br></td></tr></table>';
    const parsed = parseTooltip(272452, { name: 'Blade', quality: 4, icon: 'i', tooltip: html });
    expect(parsed.requiredRank).toBe(14);
    expect(parsed.requiredLevel).toBe(60);
  });

  it('gives no rank to an ordinary item', () => {
    const html = '<table><tr><td>Requires Level 60</td></tr></table>';
    const parsed = parseTooltip(1, { name: 'Helm', quality: 4, icon: 'i', tooltip: html });
    expect(parsed.requiredRank).toBeNull();
    expect(parsed.requiredLevel).toBe(60);
  });
});
