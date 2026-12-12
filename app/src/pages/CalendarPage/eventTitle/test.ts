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

  it('adds the name of the raid group the event is reserved for', () => {
    expect(
      suggestEventTitle({
        raidName: 'Hyjal Summit',
        difficultyName: 'normal',
        singleDifficulty: true,
        existingTitles: [],
        groupName: 'Groupe 1',
      }),
    ).toBe('Hyjal Summit - Groupe 1');
    expect(
      suggestEventTitle({
        raidName: 'Manaforge Omega',
        difficultyName: 'HEROIC',
        singleDifficulty: false,
        existingTitles: [],
        groupName: 'Groupe 2',
      }),
    ).toBe('Manaforge Omega - Heroic - Groupe 2');
  });

  it('numbers the raid nights of a same group, not those of another group', () => {
    const args = { raidName: 'Hyjal Summit', difficultyName: 'normal', singleDifficulty: true };
    const existingTitles = ['Hyjal Summit', 'Hyjal Summit - Groupe 1'];

    expect(suggestEventTitle({ ...args, existingTitles, groupName: 'Groupe 1' })).toBe(
      'Hyjal Summit - Groupe 1 #2',
    );
    expect(suggestEventTitle({ ...args, existingTitles, groupName: 'Groupe 2' })).toBe(
      'Hyjal Summit - Groupe 2',
    );
  });
});
