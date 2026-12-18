import { isTitleSourceChanged, suggestEventTitle } from '.';

describe('isTitleSourceChanged', () => {
  const event = { raidDifficultyId: 41, rosterId: 7 };

  it('is false when the form sends the raid and the roster of the event back', () => {
    expect(isTitleSourceChanged(event, { raidDifficultyId: '41', rosterId: '7' })).toBe(false);
  });

  it('is false for an event without raid nor roster, left as is', () => {
    expect(
      isTitleSourceChanged(
        { raidDifficultyId: null, rosterId: null },
        { raidDifficultyId: '', rosterId: '' },
      ),
    ).toBe(false);
  });

  it('is true when the difficulty changes', () => {
    expect(isTitleSourceChanged(event, { raidDifficultyId: '42', rosterId: '7' })).toBe(true);
  });

  it('is true when the night is no longer reserved for its roster', () => {
    expect(isTitleSourceChanged(event, { raidDifficultyId: '41', rosterId: '' })).toBe(true);
  });
});

describe('suggestEventTitle', () => {
  it('names a Retail event after its raid and difficulty', () => {
    expect(
      suggestEventTitle({
        raidName: 'Manaforge Omega',
        difficultyName: 'HEROIC',
        singleDifficulty: false,
        existingTitles: [],
      }),
    ).toBe('Manaforge Omega - Heroic');
  });

  it('drops the difficulty when the version has a single one (WoW Forever)', () => {
    expect(
      suggestEventTitle({
        raidName: 'Hyjal Summit',
        difficultyName: 'normal',
        singleDifficulty: true,
        existingTitles: [],
      }),
    ).toBe('Hyjal Summit');
  });

  it('numbers an event whose title is already taken', () => {
    expect(
      suggestEventTitle({
        raidName: 'Hyjal Summit',
        difficultyName: 'normal',
        singleDifficulty: true,
        existingTitles: ['Hyjal Summit', 'Hyjal Summit #2', 'Hyjal Summit - Normal'],
      }),
    ).toBe('Hyjal Summit #3');
  });

  it('adds the name of the roster the event is reserved for', () => {
    expect(
      suggestEventTitle({
        raidName: 'Hyjal Summit',
        difficultyName: 'normal',
        singleDifficulty: true,
        existingTitles: [],
        rosterName: 'Roster 1',
      }),
    ).toBe('Hyjal Summit - Roster 1');
    expect(
      suggestEventTitle({
        raidName: 'Manaforge Omega',
        difficultyName: 'HEROIC',
        singleDifficulty: false,
        existingTitles: [],
        rosterName: 'Roster 2',
      }),
    ).toBe('Manaforge Omega - Heroic - Roster 2');
  });

  it('numbers the raid nights of a same roster, not those of another roster', () => {
    const args = { raidName: 'Hyjal Summit', difficultyName: 'normal', singleDifficulty: true };
    const existingTitles = ['Hyjal Summit', 'Hyjal Summit - Roster 1'];

    expect(suggestEventTitle({ ...args, existingTitles, rosterName: 'Roster 1' })).toBe(
      'Hyjal Summit - Roster 1 #2',
    );
    expect(suggestEventTitle({ ...args, existingTitles, rosterName: 'Roster 2' })).toBe(
      'Hyjal Summit - Roster 2',
    );
  });
});
