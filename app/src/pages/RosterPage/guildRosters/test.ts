import {
  guildRosterErrorCode,
  moveRoster,
  NO_ROSTER,
  rosterIdOfValue,
  rosterOptions,
  rosterValueOf,
  suggestRosterName,
  toggleAll,
  toggleSelection,
  visibleSelection,
} from '.';

describe('roster select', () => {
  it('offers « none » first, then the rosters in their order', () => {
    expect(
      rosterOptions(
        [
          { id: 2, name: 'Roster 1' },
          { id: 5, name: 'Roster 2' },
        ],
        'Aucun',
      ),
    ).toEqual([
      { value: NO_ROSTER, label: 'Aucun' },
      { value: '2', label: 'Roster 1' },
      { value: '5', label: 'Roster 2' },
    ]);
  });

  it('round-trips a roster and the absence of roster', () => {
    expect(rosterIdOfValue(rosterValueOf(5))).toBe(5);
    expect(rosterValueOf(null)).toBe(NO_ROSTER);
    expect(rosterValueOf(undefined)).toBe(NO_ROSTER);
    expect(rosterIdOfValue(NO_ROSTER)).toBeNull();
    expect(rosterIdOfValue(null)).toBeNull();
  });
});

describe('moveRoster', () => {
  it('swaps a roster with its neighbour', () => {
    expect(moveRoster([1, 2, 3], 2, -1)).toEqual([2, 1, 3]);
    expect(moveRoster([1, 2, 3], 2, 1)).toEqual([1, 3, 2]);
  });

  it('leaves the order unchanged at either end, or for an unknown roster', () => {
    expect(moveRoster([1, 2, 3], 1, -1)).toEqual([1, 2, 3]);
    expect(moveRoster([1, 2, 3], 3, 1)).toEqual([1, 2, 3]);
    expect(moveRoster([1, 2, 3], 9, 1)).toEqual([1, 2, 3]);
  });
});

describe('suggestRosterName', () => {
  it('numbers the next roster', () => {
    expect(suggestRosterName([])).toBe('Roster 1');
    expect(suggestRosterName([{ name: 'Roster 1' }])).toBe('Roster 2');
  });

  it('skips a number already taken, whatever the case', () => {
    expect(suggestRosterName([{ name: 'Mythique' }, { name: 'roster 3' }])).toBe('Roster 4');
  });
});

describe('selection', () => {
  const visible = [{ id: 1 }, { id: 2 }, { id: 3 }];

  it('toggles a character', () => {
    expect([...toggleSelection(new Set([1]), 2)]).toEqual([1, 2]);
    expect([...toggleSelection(new Set([1, 2]), 1)]).toEqual([2]);
  });

  it('checks every displayed character, then unchecks them', () => {
    const all = toggleAll(new Set([1]), visible);
    expect([...all].sort()).toEqual([1, 2, 3]);
    expect([...toggleAll(all, visible)]).toEqual([]);
  });

  it('keeps hidden checked characters when checking the displayed ones', () => {
    expect([...toggleAll(new Set([9]), visible)].sort()).toEqual([1, 2, 3, 9]);
  });

  it('acts only on the checked characters still displayed', () => {
    expect(visibleSelection(new Set([2, 9]), visible)).toEqual([2]);
  });
});

describe('guildRosterErrorCode', () => {
  it('reads the code of the rejected body', () => {
    expect(guildRosterErrorCode({ error: 'name_taken', message: 'taken' })).toBe('name_taken');
    expect(guildRosterErrorCode({ error: 'not_found' })).toBe('not_found');
  });

  it('ignores an unknown code or a network error', () => {
    expect(guildRosterErrorCode({ error: 'boom' })).toBeNull();
    expect(guildRosterErrorCode(new Error('Network Error'))).toBeNull();
    expect(guildRosterErrorCode(null)).toBeNull();
  });
});
