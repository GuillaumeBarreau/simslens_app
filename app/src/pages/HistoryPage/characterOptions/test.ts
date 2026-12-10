import { characterOptions } from '.';

describe('characterOptions', () => {
  it('offers one option per first name, in roster order', () => {
    expect(
      characterOptions([
        { name: 'Kiza' },
        { name: 'Arthas' },
        // WoW Forever : même prénom, autre nom de famille.
        { name: 'Kiza' },
      ]),
    ).toEqual([
      { value: 'Kiza', label: 'Kiza' },
      { value: 'Arthas', label: 'Arthas' },
    ]);
  });

  it('handles an empty roster', () => {
    expect(characterOptions([])).toEqual([]);
  });
});
