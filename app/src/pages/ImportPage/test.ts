import { describe, expect, it } from 'vitest';

import { initialState, reducer } from './ImportPage.reducers';
import { rowsToSlim, type SlimRow, unknownResponses } from './utils';

const HEADERS = ['player', 'date', 'time', 'itemID', 'itemString', 'response', 'instance', 'owner'];

describe('rowsToSlim', () => {
  it('keeps item ids of any length (WoW Forever, SIMS-161)', () => {
    const slim = rowsToSlim([
      HEADERS,
      ['Kwe-Mograine', '18/12/26', '21:04:11', '279033', '', 'Best in Slot', 'Onyxia', ''],
      ['Aria-Mograine', '18/12/26', '21:10:00', '8345', '', 'Upgrade', 'Onyxia', ''],
      ['Thrall-Mograine', '18/12/26', '21:12:00', '', 'item:19019:0:0', 'Upgrade', 'Onyxia', ''],
    ]);
    expect(slim.map((r) => r.itemID)).toEqual([279033, 8345, 19019]);
    expect(slim[0]).toMatchObject({ player: 'Kwe-Mograine', response: 'Best in Slot' });
  });
});

const row = (response: string): SlimRow => ({
  player: 'Kwe-Mograine',
  date: '18/12/26',
  time: '21:04:11',
  itemID: 279033,
  response,
  instance: 'Onyxia',
  owner: '',
});

describe('unknownResponses', () => {
  it('lists the responses outside the known ones, most frequent first', () => {
    const rows = [row('Mainspec/Need'), row('Upgrade'), row('Pass'), row('Mainspec/Need')];
    expect(unknownResponses(rows, ['Upgrade'])).toEqual([
      { value: 'Mainspec/Need', count: 2 },
      { value: 'Pass', count: 1 },
    ]);
  });
});

describe('ImportPage reducer', () => {
  it('replaces a response in every row that carries it', () => {
    const state = { ...initialState, rowsAll: [row('Need'), row('Upgrade'), row('Need')] };
    const next = reducer(state, {
      type: 'REPLACE_RESPONSE',
      payload: { from: 'Need', to: 'Best in Slot' },
    });
    expect(next.rowsAll.map((r) => r.response)).toEqual([
      'Best in Slot',
      'Upgrade',
      'Best in Slot',
    ]);
  });

  it('keeps the players the import could not match, apart from ambiguous ones', () => {
    const next = reducer(initialState, {
      type: 'SET_IMPORT_REPORT',
      payload: { skipped: ['Inconnu-Mograine'], ambiguous: ['Aria-Mograine'] },
    });
    expect(next).toMatchObject({
      skippedPlayers: ['Inconnu-Mograine'],
      ambiguousPlayers: ['Aria-Mograine'],
    });
  });
});
