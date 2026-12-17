import { buildGear, fromTooltip, sourceOf, toCandidate } from '../lib/gearSources';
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
    // Verts exclus (SIMS-145) : la liste ne garde que le rare et mieux.
    expect(toCandidate(row(3, 'Green', { quality: { type: 'UNCOMMON' } }))).toBeNull();
    expect(toCandidate(row(4, 'Blue', { quality: { type: 'RARE' } }))).not.toBeNull();
    expect(toCandidate(row(3, 'Shirt', { inventory_type: { type: 'BODY' } }))).toBeNull();
    expect(toCandidate(row(4, 'Tabard', { inventory_type: { type: 'TABARD' } }))).toBeNull();
    expect(toCandidate(row(5, 'Bag', { is_equippable: false }))).toBeNull();
    expect(toCandidate(row(6, "Tigole's Boomstick (TEST)"))).toBeNull();
    expect(toCandidate(row(7, 'Monster - Sword, Horde'))).toBeNull();
    expect(toCandidate(row(9, 'Template Item'))).toBeNull();
  });

  it('leaves out an item below item level 55 (SIMS-145)', () => {
    expect(toCandidate(row(10, 'Low Helm', { level: 54 }))).toBeNull();
    expect(toCandidate(row(11, 'Unknown Level Helm', { level: undefined }))).toBeNull();
    expect(toCandidate(row(12, 'Level 55 Helm', { level: 55 }))?.itemLevel).toBe(55);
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

describe('items the API does not list (SIMS-145)', () => {
  // Infobulle Wowhead Forever analysée (parseTooltip), d'un objet que l'API répond 404.
  const hidden = (id, name, fields = {}) =>
    tooltip(id, name, {
      quality: 3,
      itemLevel: 62,
      requiredLevel: 58,
      inventoryType: 12,
      itemClass: 4,
      itemSubClass: 0,
      role: 'dps',
      ...fields,
    });

  it('reads a candidate from the tooltip, with the same rules as the API rows', () => {
    expect(fromTooltip(hidden(18465, "Royal Seal of Eldre'Thalas"))).toEqual({
      blizzardId: 18465,
      name: "Royal Seal of Eldre'Thalas",
      quality: 3,
      itemLevel: 62,
      requiredLevel: 58,
      inventoryType: 12,
      itemClass: 4,
      itemSubClass: 0,
    });
    expect(fromTooltip(hidden(1, 'Grey Ring', { quality: 1 }))).toBeNull();
    expect(fromTooltip(hidden(8, 'Green Ring', { quality: 2 }))).toBeNull();
    expect(fromTooltip(hidden(2, 'Shirt', { inventoryType: 4 }))).toBeNull();
    expect(fromTooltip(hidden(3, 'Quest Item', { inventoryType: null }))).toBeNull();
    expect(fromTooltip(hidden(4, 'Monster - Sword'))).toBeNull();
    // Une recette reprend l'emplacement de l'objet qu'elle produit : elle n'est pas équipable.
    expect(fromTooltip(hidden(5, 'Schematic: Major Recombobulator'))).toBeNull();
    expect(fromTooltip(hidden(6, 'Plans: Evergreen Shield', { inventoryType: 14 }))).toBeNull();
    expect(fromTooltip(hidden(7, 'Stone of Pierce', { quality: 6, itemLevel: 1 }))).toBeNull();
    expect(fromTooltip(hidden(9, 'Low Ring', { itemLevel: 54 }))).toBeNull();
    expect(fromTooltip(hidden(10, 'Level 55 Ring', { itemLevel: 55 }))?.itemLevel).toBe(55);
  });

  it('adds them to the gear, flagged, with the same source rules and limits', () => {
    const gear = buildGear({
      rows: [row(30, 'Listed Helm')],
      craftedBy: new Map([[18637, 'Engineering']]),
      tooltips: new Map([[30, tooltip(30, 'Listed Helm')]]),
      raidItemIds: new Set([18406]),
      maxItemLevel: 75,
      wowheadOnly: [
        hidden(18465, "Royal Seal of Eldre'Thalas"),
        hidden(18637, 'Major Recombobulator', { itemLevel: 55 }),
        hidden(18406, 'Onyxia Blood Talisman'),
        hidden(30, 'Listed Helm'),
        hidden(19000, 'Unreleased Trinket', { itemLevel: 88 }),
      ],
    });
    expect(gear.items.map((i) => [i.blizzardId, i.source, i.listedBy ?? 'api'])).toEqual([
      [30, 'other', 'api'],
      [18465, 'other', 'wowhead'],
      [18637, 'craft', 'wowhead'],
    ]);
    expect(gear.items[1]).toMatchObject({ icon: 'inv_helmet_01', role: 'dps' });
    expect(gear.listedByWowhead).toBe(2);
    expect(gear.aboveContent).toBe(1);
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
