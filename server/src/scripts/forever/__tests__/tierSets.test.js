/**
 * Ensembles Tier 1 de WoW Forever (SIMS-161) : lecture de l'ensemble dans
 * l'infobulle, appariement jeton → pièces, et cohérence de tier-sets.json.
 */
import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildTierSets, TIER_SET_CATALOG, tierPieceCandidates, TOKEN_SLOTS } from '../lib/tierSets';
import { parseTooltip } from '../lib/wowheadTooltip';

const DATA = path.join(__dirname, '../../data/forever');
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));

describe('parseTooltip — item set', () => {
  it('reads the set id, name and piece ids', () => {
    const tooltip =
      '<table><tr><td><b class="q4">Handguards of Glory</b></td></tr></table>' +
      '<span class="q"><a href="/forever/item-set=2103/battleplate-of-glory" class="q">Battleplate of Glory</a> (0/6)</span>' +
      '<div class="q0 indent"><span><!--si280910--><a href="/forever/item=280910/x">Greathelm of Glory</a></span>' +
      '<span><!--si280909:273950--><a href="/forever/item=280909/y">Pauldrons of Glory</a></span></div>';
    const parsed = parseTooltip(280905, {
      name: 'Handguards of Glory',
      quality: 4,
      icon: 'i',
      tooltip,
    });
    expect(parsed.itemSet).toEqual({
      id: 2103,
      name: 'Battleplate of Glory',
      pieceIds: [280910, 280909],
    });
  });

  it('is null for an item outside any set', () => {
    const parsed = parseTooltip(1, { name: 'Ring', quality: 4, icon: 'i', tooltip: '<b>Ring</b>' });
    expect(parsed.itemSet).toBeNull();
  });
});

describe('buildTierSets', () => {
  const SLOT_TYPES = { head: 1, shoulders: 3, chest: 5, hands: 10, legs: 7, feet: 8 };
  const tokens = TOKEN_SLOTS.map((slot, index) => ({
    blizzardId: 100 + index,
    name: `Corrupted ${slot} of the Harbinger`,
    tokenSlot: slot,
    allowableClasses: [1, 7, 9],
  }));
  const catalog = { 'Battleplate of Glory': { classId: 1, specs: ['Protection'], role: 'tank' } };
  const pieceIds = TOKEN_SLOTS.map((_, index) => 200 + index);
  const piece = (slot, index, overrides = {}) => ({
    id: 200 + index,
    name: `${slot} of Glory`,
    inventoryType: SLOT_TYPES[slot],
    classes: [1],
    itemSet: { id: 2103, name: 'Battleplate of Glory', pieceIds },
    ...overrides,
  });

  it('links every piece of a catalog set to the token of its slot', () => {
    const tooltips = TOKEN_SLOTS.map((slot, index) => piece(slot, index));
    const { sets, errors } = buildTierSets({ tokens, tooltips, catalog });
    expect(errors).toEqual([]);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({
      itemSetId: 2103,
      classId: 1,
      specs: ['Protection'],
      role: 'tank',
      tokenGroup: 'harbinger',
    });
    expect(sets[0].pieces.hands).toEqual({ blizzardId: 203, name: 'hands of Glory', tokenId: 103 });
  });

  it('reports a set with a missing slot instead of publishing it', () => {
    const tooltips = TOKEN_SLOTS.slice(0, 5).map((slot, index) => piece(slot, index));
    const { sets, errors } = buildTierSets({ tokens, tooltips, catalog });
    expect(sets).toEqual([]);
    expect(errors.join('\n')).toMatch(/feet/);
  });

  it('reports a piece of another class', () => {
    const tooltips = TOKEN_SLOTS.map((slot, index) =>
      piece(slot, index, index === 0 ? { classes: [2] } : {}),
    );
    const { sets, errors } = buildTierSets({ tokens, tooltips, catalog });
    expect(sets).toEqual([]);
    expect(errors.join('\n')).toMatch(/classe 1/);
  });

  it('reports a catalog set that Wowhead does not know', () => {
    const { sets, errors } = buildTierSets({ tokens, tooltips: [], catalog });
    expect(sets).toEqual([]);
    expect(errors).toEqual(['Battleplate of Glory : 0 ensemble(s) Wowhead trouvé(s), 1 attendu']);
  });

  it('keeps only single-class armour of a token slot, level 70 or more, as candidates', () => {
    expect(
      tierPieceCandidates([
        { blizzardId: 1, itemLevel: 72, inventoryType: 5, allowableClasses: [1] },
        { blizzardId: 2, itemLevel: 72, inventoryType: 5, allowableClasses: [] },
        { blizzardId: 3, itemLevel: 65, inventoryType: 5, allowableClasses: [1] },
        { blizzardId: 4, itemLevel: 72, inventoryType: 11, allowableClasses: [1] },
      ]),
    ).toEqual([1]);
  });
});

describe('tier-sets.json', () => {
  const { sets } = readJson('tier-sets.json');
  const { specializations, classes } = readJson('specializations.json');
  const tokens = readJson('items.json').filter((item) => item.tokenSlot);
  const gearIds = new Set(
    fs
      .readFileSync(path.join(DATA, 'gear.jsonl'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line).blizzardId),
  );

  it('has every set of the catalog, with six pieces', () => {
    expect(sets.map((s) => s.name).sort()).toEqual(Object.keys(TIER_SET_CATALOG).sort());
    for (const set of sets) expect(Object.keys(set.pieces)).toEqual(TOKEN_SLOTS);
  });

  it('gives at least one set to every Forever class', () => {
    for (const cls of classes) expect(sets.some((s) => s.classId === cls.id)).toBe(true);
  });

  it('only names specializations of the set class', () => {
    for (const set of sets) {
      const className = classes.find((c) => c.id === set.classId).name.toLowerCase();
      const known = specializations.filter((s) => s.class === className).map((s) => s.name);
      for (const spec of set.specs) expect(known, set.name).toContain(spec);
    }
  });

  it('points to tokens of the right slot and class, and to pieces listed in gear.jsonl', () => {
    for (const set of sets) {
      for (const [slot, piece] of Object.entries(set.pieces)) {
        const token = tokens.find((t) => t.blizzardId === piece.tokenId);
        expect(token?.tokenSlot, piece.name).toBe(slot);
        expect(token.allowableClasses).toContain(set.classId);
        expect(gearIds.has(piece.blizzardId), piece.name).toBe(true);
      }
    }
  });
});
