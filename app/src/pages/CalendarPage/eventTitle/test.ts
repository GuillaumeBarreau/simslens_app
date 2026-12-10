import { suggestEventTitle } from '.';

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
});
