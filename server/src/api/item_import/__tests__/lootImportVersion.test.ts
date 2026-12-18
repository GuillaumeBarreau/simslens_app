// Import RCLootCouncil selon la version du jeu de la guilde (SIMS-161).

import { importedItemId, importGameVersion, matchPlayersByName } from '../lootImportVersion';

describe('importedItemId', () => {
  it('keeps a Retail id as is', () => {
    expect(importedItemId('retail', 212405)).toBe(212405);
    expect(importedItemId('retail', '212405')).toBe(212405);
  });

  it('moves a Forever id to the Forever range, short ids included', () => {
    expect(importedItemId('forever', 279033)).toBe(1_000_279_033);
    expect(importedItemId('forever', '8345')).toBe(1_000_008_345);
    expect(importedItemId('forever', 'item:19019:0:0')).toBe(1_000_019_019);
  });

  it('gives null without an id', () => {
    expect(importedItemId('forever', '')).toBeNull();
    expect(importedItemId('forever', null)).toBeNull();
    expect(importedItemId('forever', 'none')).toBeNull();
    expect(importedItemId('retail', 0)).toBeNull();
  });
});

describe('importGameVersion', () => {
  it('reads the guild version, Retail by default', () => {
    expect(importGameVersion({ id: 1, gameVersion: 'forever' })).toBe('forever');
    expect(importGameVersion({ id: 1, gameVersion: null })).toBe('retail');
    expect(importGameVersion(null)).toBe('retail');
  });
});

describe('matchPlayersByName', () => {
  const characters = [
    { id: 1, name: 'Kwe', surname: 'Kefaya' },
    { id: 2, name: 'Aria', surname: 'Dawn' },
    { id: 3, name: 'Aria', surname: 'Dusk' },
    { id: 4, name: 'Thrall', surname: '' },
  ];

  it('matches a player by first name, whatever the realm written by the addon', () => {
    const { lookup, ambiguous } = matchPlayersByName(
      ['Kwe-Mograine', 'thrall-Nethergarde'],
      characters,
    );
    expect(lookup).toEqual({ 'kwe|mograine': 1, 'thrall|nethergarde': 4 });
    expect(ambiguous).toEqual([]);
  });

  it('matches « first name last name » too', () => {
    expect(matchPlayersByName(['Aria Dusk-Mograine'], characters).lookup).toEqual({
      'aria dusk|mograine': 3,
    });
  });

  it('never guesses between two characters with the same first name', () => {
    const { lookup, ambiguous } = matchPlayersByName(
      ['Aria-Mograine', 'Aria-Mograine'],
      characters,
    );
    expect(lookup).toEqual({});
    expect(ambiguous).toEqual(['Aria-Mograine']);
  });

  it('leaves an unknown player out, without calling it ambiguous', () => {
    expect(matchPlayersByName(['Inconnu-Mograine'], characters)).toEqual({
      lookup: {},
      ambiguous: [],
    });
  });
});
