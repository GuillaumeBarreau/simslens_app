import {
  assertEventTimes,
  discordChannelLink,
  isStartTimeChange,
  onePerAccount,
  splitGroupSignups,
  unansweredCharacters,
} from '../event.rules';

const stored = {
  startTime: new Date('2026-12-16T20:00:00Z'),
  endTime: new Date('2026-12-16T23:00:00Z'),
};

describe('assertEventTimes', () => {
  it('accepts a change that does not touch the times', () => {
    expect(() => assertEventTimes({}, stored)).not.toThrow();
  });

  it('accepts an end after the stored start', () => {
    expect(() => assertEventTimes({ endTime: '2026-12-16T22:00:00Z' }, stored)).not.toThrow();
  });

  it('refuses an end before the stored start', () => {
    expect(() => assertEventTimes({ endTime: '2026-12-16T19:00:00Z' }, stored)).toThrow(
      expect.objectContaining({ statusCode: 400, code: 'invalid_event_times' }),
    );
  });

  it('refuses a start after the stored end', () => {
    expect(() => assertEventTimes({ startTime: '2026-12-17T01:00:00Z' }, stored)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('compares the two times of the request when both are sent', () => {
    expect(() =>
      assertEventTimes(
        { startTime: '2026-12-18T20:00:00Z', endTime: '2026-12-18T23:00:00Z' },
        stored,
      ),
    ).not.toThrow();
  });

  it('leaves an event without stored times to the other checks', () => {
    expect(() => assertEventTimes({ endTime: '2026-12-16T19:00:00Z' }, null)).not.toThrow();
  });
});

describe('isStartTimeChange', () => {
  it('is not a change when the form sends the stored start back', () => {
    expect(isStartTimeChange('2026-12-16T20:00:00.000Z', stored.startTime)).toBe(false);
  });

  it('is not a change when no start is sent', () => {
    expect(isStartTimeChange(undefined, stored.startTime)).toBe(false);
  });

  it('is a change when the night is moved', () => {
    expect(isStartTimeChange('2026-12-17T20:00:00.000Z', stored.startTime)).toBe(true);
  });

  it('is a change when the event had no start', () => {
    expect(isStartTimeChange('2026-12-17T20:00:00.000Z', null)).toBe(true);
  });
});

describe('onePerAccount', () => {
  it('keeps the first character of each account', () => {
    const characters = [
      { id: 1, name: 'Main', userId: 'u1' },
      { id: 2, name: 'Alt', userId: 'u1' },
      { id: 3, name: 'Other', userId: 'u2' },
    ];
    expect(onePerAccount(characters).map((c) => c.id)).toEqual([1, 3]);
  });

  it('keeps every character without account', () => {
    const characters = [
      { id: 1, name: 'A', userId: null },
      { id: 2, name: 'B', userId: null },
    ];
    expect(onePerAccount(characters)).toHaveLength(2);
  });
});

describe('discordChannelLink', () => {
  it('points to the Discord server of the realm, not to the realm id', () => {
    expect(discordChannelLink('111222333', '999')).toBe(
      'https://discord.com/channels/111222333/999',
    );
  });

  it('gives no link without a Discord server', () => {
    expect(discordChannelLink(null, '999')).toBeNull();
  });
});

describe('splitGroupSignups', () => {
  const signups = [{ characterId: 1 }, { characterId: 2 }, { characterId: 3 }];
  const owners = new Map<number, string | null>([
    [1, 'A'],
    [2, 'B'],
    [3, null],
  ]);

  it('keeps every signup in the composition of an event open to everyone', () => {
    expect(splitGroupSignups(signups, owners, null)).toEqual({ members: signups, candidates: [] });
  });

  it('puts the members of the raid group in the composition, the others apart', () => {
    const { members, candidates } = splitGroupSignups(signups, owners, ['A']);
    expect(members).toEqual([{ characterId: 1 }]);
    expect(candidates).toEqual([{ characterId: 2 }, { characterId: 3 }]);
  });

  it('compares accounts whatever their type', () => {
    const { members } = splitGroupSignups([{ characterId: 1 }], new Map([[1, '42']]), [
      42 as unknown as string,
    ]);
    expect(members).toHaveLength(1);
  });
});

describe('unansweredCharacters', () => {
  const characters = [
    { id: 1, userId: 'A' },
    { id: 2, userId: 'A' },
    { id: 3, userId: 'B' },
    { id: 4, userId: 'C' },
    { id: 5, userId: null },
  ];

  it('lists every character without signup on an event open to everyone', () => {
    const ids = unansweredCharacters(characters, new Set([1]), null).map((c) => c.id);
    expect(ids).toEqual([2, 3, 4, 5]);
  });

  it('only expects the members of the raid group, one character each', () => {
    const ids = unansweredCharacters(characters, new Set(), ['A', 'B']).map((c) => c.id);
    expect(ids).toEqual([1, 3]);
  });

  it('does not list a member who answered with any of their characters', () => {
    const ids = unansweredCharacters(characters, new Set([2]), ['A', 'B']).map((c) => c.id);
    expect(ids).toEqual([3]);
  });

  it('never expects a player outside the group, even without any answer', () => {
    expect(unansweredCharacters(characters, new Set([1, 3]), ['A', 'B'])).toEqual([]);
  });
});
