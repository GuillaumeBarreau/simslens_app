import dayjs from 'dayjs';
import { toRaidGroup } from 'services/raidGroup.service';
import type { Character } from 'types/character.types';
import type { DungeonAvailability } from 'types/dungeon.types';
import type { RaidGroup, RaidGroupResponse, RaidGroupSession } from 'types/raidGroup.types';
import { describe, expect, it } from 'vitest';

import {
  assignmentsByUser,
  availableCountOn,
  buildCandidates,
  buildNightRoster,
  buildPlayers,
  coversSession,
  defaultSession,
  isPastWeek,
  nextGroupName,
  raidSlotsByUser,
  raidWeekStart,
  readApiError,
  sessionConflictsByUser,
  shiftWeek,
  suggestRole,
  uncoveredSessions,
  weekDays,
} from './index';

const WEEK = '2026-12-16';

function character(overrides: Partial<Character>): Character {
  return {
    id: 1,
    name: 'Aria',
    class: 'mage',
    realm: 'x',
    status: 'approved',
    ...overrides,
  } as Character;
}

function availability(overrides: Partial<DungeonAvailability>): DungeonAvailability {
  return {
    id: 1,
    userId: 'A',
    realmId: 3,
    // Stockée à minuit local, comme le fait la fenêtre de disponibilités.
    date: new Date(2026, 11, 16).toISOString(),
    startTime: '20:00',
    endTime: '23:00',
    type: 'RAID',
    roles: '["DPS"]',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

function session(date: string, startTime = '20:00', endTime = '23:00', id = 1): RaidGroupSession {
  return { id, title: 'Soirée', date, startTime, endTime, absentUserIds: [], responses: [] };
}

function group(overrides: Partial<RaidGroup>): RaidGroup {
  return {
    id: 1,
    realmId: 3,
    raidId: 10,
    weekStart: WEEK,
    weekEnd: '2026-12-22',
    closed: false,
    name: 'Groupe 1',
    note: null,
    raid: { id: 10, name: 'Raid A', maxPlayers: 40, image_button_small: null },
    members: [],
    sessions: [],
    ...overrides,
  };
}

describe('raid week', () => {
  it.each([
    ['2026-12-16', '2026-12-16'],
    ['2026-12-12', '2026-12-09'],
    ['2026-12-15', '2026-12-09'],
    ['2026-12-22', '2026-12-16'],
    ['2026-12-23', '2026-12-23'],
  ])('puts %s in the week of the reset of %s', (date, weekStart) => {
    expect(raidWeekStart(date)).toBe(weekStart);
  });

  it('lists seven days, from the reset to the eve of the next one', () => {
    expect(weekDays(WEEK)).toEqual([
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ]);
  });

  it('moves from week to week, across a year', () => {
    expect(shiftWeek(WEEK, 1)).toBe('2026-12-23');
    expect(shiftWeek(WEEK, -1)).toBe('2026-12-09');
    expect(shiftWeek('2026-12-30', 1)).toBe('2027-01-06');
  });

  it('considers a week past once its last day is over', () => {
    expect(isPastWeek(WEEK, '2026-12-22')).toBe(false);
    expect(isPastWeek(WEEK, '2026-12-23')).toBe(true);
    expect(isPastWeek(WEEK, '2026-12-10')).toBe(false);
  });
});

describe('buildPlayers', () => {
  it('keeps one player per account, named after their first character', () => {
    const players = buildPlayers([
      character({ id: 1, name: 'Zed', userId: 'u1', class: 'warrior' }),
      character({ id: 2, name: 'Zedalt', userId: 'u1', class: 'priest' }),
      character({ id: 3, name: 'Aria', userId: 'u2' }),
    ]);

    expect(players.map((player) => player.name)).toEqual(['Aria', 'Zed']);
    expect(players[1]).toMatchObject({
      userId: 'u1',
      class: 'warrior',
      characterNames: ['Zed', 'Zedalt'],
    });
  });

  it('leaves out characters without an account, and archived ones', () => {
    const players = buildPlayers([
      character({ id: 1, name: 'Ghost', userId: null }),
      character({ id: 2, name: 'Old', userId: 'u3', archived: 1 }),
    ]);
    expect(players).toEqual([]);
  });

  it('reads the role from the character, then from its specialization', () => {
    const [healer, tank, dps] = buildPlayers([
      character({ id: 1, name: 'A', userId: 'u1', role: 'healer' }),
      character({ id: 2, name: 'B', userId: 'u2', specialization: { role: 'TANK' } as never }),
      character({ id: 3, name: 'C', userId: 'u3', specialization: { role: 'MELEE' } as never }),
    ]);
    expect([healer.role, tank.role, dps.role]).toEqual(['HEALER', 'TANK', 'DPS']);
  });
});

describe('raidSlotsByUser', () => {
  it('keeps the RAID slots of the week, per player, in order', () => {
    const slots = raidSlotsByUser(
      [
        availability({ id: 1, userId: 'A', date: new Date(2026, 11, 18).toISOString() }),
        availability({ id: 2, userId: 'A', roles: '["TANK","DPS"]' }),
        availability({ id: 3, userId: 'B' }),
      ],
      WEEK,
    );

    expect(slots.get('A')).toEqual([
      { date: '2026-12-16', startTime: '20:00', endTime: '23:00', roles: ['TANK', 'DPS'] },
      { date: '2026-12-18', startTime: '20:00', endTime: '23:00', roles: ['DPS'] },
    ]);
    expect(slots.get('B')).toHaveLength(1);
  });

  it('ignores dungeon slots and slots of another week', () => {
    const slots = raidSlotsByUser(
      [
        availability({ id: 1, type: 'M+' }),
        availability({ id: 2, type: 'M0' }),
        availability({ id: 3, date: new Date(2026, 11, 23).toISOString() }),
        availability({ id: 4, date: new Date(2026, 11, 15).toISOString() }),
      ],
      WEEK,
    );
    expect(slots.size).toBe(0);
  });

  it('survives a corrupted list of roles', () => {
    const slots = raidSlotsByUser([availability({ roles: 'not json' })], WEEK);
    expect(slots.get('A')?.[0].roles).toEqual([]);
  });
});

describe('coversSession', () => {
  const slot = (startTime: string, endTime: string, date = WEEK) => ({
    date,
    startTime,
    endTime,
    roles: [],
  });

  it('accepts a slot that covers the whole session', () => {
    expect(coversSession([slot('20:00', '23:00')], session(WEEK))).toBe(true);
    expect(coversSession([slot('19:00', '23:30')], session(WEEK))).toBe(true);
  });

  it.each([
    ['starts too late', '20:30', '23:00'],
    ['ends too early', '20:00', '22:00'],
  ])('refuses a slot that %s', (_label, startTime, endTime) => {
    expect(coversSession([slot(startTime, endTime)], session(WEEK))).toBe(false);
  });

  it('refuses a slot of another day', () => {
    expect(coversSession([slot('20:00', '23:00', '2026-12-17')], session(WEEK))).toBe(false);
  });

  it('handles sessions and slots that end after midnight', () => {
    expect(coversSession([slot('20:00', '01:00')], session(WEEK, '21:00', '00:30'))).toBe(true);
    expect(coversSession([slot('20:00', '23:59')], session(WEEK, '21:00', '00:30'))).toBe(false);
  });

  it('does not add up two slots', () => {
    expect(coversSession([slot('20:00', '21:30'), slot('21:30', '23:00')], session(WEEK))).toBe(
      false,
    );
  });
});

describe('uncoveredSessions', () => {
  it('lists the sessions a player cannot play, all of them without any slot', () => {
    const sessions = [
      session(WEEK, '20:00', '23:00', 1),
      session('2026-12-18', '20:00', '23:00', 2),
    ];
    const slots = [{ date: WEEK, startTime: '20:00', endTime: '23:00', roles: [] }];

    expect(uncoveredSessions(slots, sessions).map((s) => s.id)).toEqual([2]);
    expect(uncoveredSessions(undefined, sessions).map((s) => s.id)).toEqual([1, 2]);
    expect(uncoveredSessions(undefined, [])).toEqual([]);
  });
});

describe('assignments and candidates', () => {
  const players = buildPlayers([
    character({ id: 1, name: 'Aria', userId: 'A' }),
    character({ id: 2, name: 'Bran', userId: 'B' }),
    character({ id: 3, name: 'Cleo', userId: 'C' }),
    character({ id: 4, name: 'Dax', userId: 'D' }),
  ]);
  const first = group({
    id: 1,
    members: [{ id: 1, userId: 'A', role: 'DPS' }],
    sessions: [session(WEEK)],
  });
  const second = group({ id: 2, name: 'Groupe 2', sessions: [session(WEEK)] });
  const otherRaid = group({
    id: 3,
    raidId: 11,
    members: [{ id: 2, userId: 'B', role: 'DPS' }],
  });
  const groups = [first, second, otherRaid];

  it('maps each player to their group, for one raid only', () => {
    const assignments = assignmentsByUser(groups, 10);
    expect(assignments.get('A')?.id).toBe(1);
    expect(assignments.has('B')).toBe(false);
    expect(assignmentsByUser(groups, 11).get('B')?.id).toBe(3);
  });

  it('flags a player already assigned to another group of the same raid', () => {
    const candidates = buildCandidates(second, groups, players, new Map());
    const aria = candidates.find((c) => c.player.userId === 'A');

    expect(aria).toMatchObject({ status: 'elsewhere', assignedTo: { id: 1, name: 'Groupe 1' } });
  });

  it('keeps a player of another raid free for this one', () => {
    const candidates = buildCandidates(second, groups, players, new Map());
    expect(candidates.find((c) => c.player.userId === 'B')?.status).toBe('free');
  });

  it('marks the members of the target group', () => {
    const candidates = buildCandidates(first, groups, players, new Map());
    expect(candidates.find((c) => c.player.userId === 'A')?.status).toBe('in_group');
  });

  it('lists available free players first, then the others, then those assigned elsewhere', () => {
    const slots = raidSlotsByUser(
      [availability({ id: 1, userId: 'D' }), availability({ id: 2, userId: 'A' })],
      WEEK,
    );
    const candidates = buildCandidates(second, groups, players, slots);

    expect(candidates.map((c) => c.player.name)).toEqual(['Dax', 'Bran', 'Cleo', 'Aria']);
    expect(candidates[0]).toMatchObject({ available: true, missedSessions: [] });
    expect(candidates[1]).toMatchObject({ available: false });
    expect(candidates[1].missedSessions).toHaveLength(1);
  });

  it('counts any declared slot as available while the group has no session', () => {
    const empty = group({ id: 4, name: 'Groupe 3' });
    const slots = raidSlotsByUser([availability({ userId: 'C' })], WEEK);
    const candidates = buildCandidates(empty, [empty], players, slots);

    expect(candidates.find((c) => c.player.userId === 'C')?.available).toBe(true);
    expect(candidates.find((c) => c.player.userId === 'B')?.available).toBe(false);
  });

  it('suggests the character role when declared, otherwise the first declared role', () => {
    const slots = raidSlotsByUser(
      [
        availability({ id: 1, userId: 'A', roles: '["HEALER","TANK"]' }),
        availability({ id: 2, userId: 'B', roles: '["DPS","TANK"]' }),
      ],
      WEEK,
    );
    const candidates = buildCandidates(group({ id: 9 }), [], players, slots);
    const of = (userId: string) => candidates.find((c) => c.player.userId === userId)!;

    expect(suggestRole(of('A'))).toBe('HEALER');
    expect(suggestRole(of('B'))).toBe('DPS');
    expect(suggestRole(of('C'))).toBe('DPS');
  });
});

describe('sessionConflictsByUser', () => {
  const member = (userId: string, id = 1) => ({ id, userId, role: 'DPS' as const });
  const raid10 = group({
    id: 1,
    members: [member('A'), member('B', 2)],
    sessions: [session(WEEK, '20:00', '23:00', 1)],
  });
  const raid20 = (sessions: RaidGroupSession[]) =>
    group({ id: 2, raidId: 11, name: 'Raid 20', members: [member('A', 3)], sessions });

  it('flags a player expected by two groups at the same time', () => {
    const other = raid20([session(WEEK, '21:00', '23:30', 5)]);
    const conflicts = sessionConflictsByUser(raid10, [raid10, other]);

    expect([...conflicts.keys()]).toEqual(['A']);
    expect(conflicts.get('A')).toEqual([
      { session: raid10.sessions[0], otherGroup: other, otherSession: other.sessions[0] },
    ]);
  });

  it('accepts two raid nights that follow each other, or fall on different days', () => {
    const after = raid20([
      session(WEEK, '23:00', '01:00', 5),
      session('2026-12-17', '20:00', '23:00', 6),
    ]);
    expect(sessionConflictsByUser(raid10, [raid10, after]).size).toBe(0);
  });

  it('sees a raid night that runs past midnight into the next one', () => {
    const late = group({
      id: 1,
      members: [member('A')],
      sessions: [session(WEEK, '22:00', '01:00', 1)],
    });
    const early = raid20([session('2026-12-17', '00:30', '02:00', 5)]);
    expect(sessionConflictsByUser(late, [late, early]).has('A')).toBe(true);
  });

  it('drops the conflict once the player declared an absence on either side', () => {
    const other = raid20([{ ...session(WEEK, '21:00', '23:30', 5), absentUserIds: ['A'] }]);
    expect(sessionConflictsByUser(raid10, [raid10, other]).size).toBe(0);
  });

  it('ignores the group itself and groups that share no player', () => {
    const strangers = group({
      id: 3,
      members: [member('C', 9)],
      sessions: [session(WEEK, '20:00', '23:00', 7)],
    });
    expect(sessionConflictsByUser(raid10, [raid10, strangers]).size).toBe(0);
  });
});

describe('buildNightRoster: who is there for one raid night', () => {
  const players = buildPlayers([
    character({ id: 1, name: 'Aria', userId: 'A' }),
    character({ id: 2, name: 'Bran', userId: 'B' }),
    character({ id: 3, name: 'Cleo', userId: 'C', role: 'healer' }),
    character({ id: 4, name: 'Dune', userId: 'D' }),
  ]);
  const answer = (
    userId: string,
    status: string,
    overrides: Partial<RaidGroupResponse> = {},
  ): RaidGroupResponse => ({
    userId,
    characterId: 1,
    status,
    role: null,
    lateTime: null,
    isMember: ['A', 'B'].includes(userId),
    ...overrides,
  });
  const slotOn = (date: string, roles: Array<'TANK' | 'HEALER' | 'DPS'> = ['DPS']) => ({
    date,
    startTime: '19:00',
    endTime: '23:30',
    roles,
  });
  const night = (responses: RaidGroupResponse[], absentUserIds: string[] = []) => ({
    ...session(WEEK),
    responses,
    absentUserIds,
  });
  const team = (nights: RaidGroupSession[]) =>
    group({
      id: 1,
      members: [
        { id: 1, userId: 'A', role: 'DPS' },
        { id: 2, userId: 'B', role: 'TANK' },
      ],
      sessions: nights,
    });
  const roster = (
    target: RaidGroup,
    weekGroups: RaidGroup[] = [target],
    slots = new Map<string, ReturnType<typeof slotOn>[]>(),
  ) => buildNightRoster(target, target.sessions[0], weekGroups, players, slots);
  const stateOf = (result: ReturnType<typeof roster>, userId: string) =>
    result.members.find((entry) => entry.member.userId === userId);

  it('reads the state of each member from their answer to the raid night', () => {
    const result = roster(
      team([night([answer('A', 'PRESENT'), answer('B', 'LATE', { lateTime: '21:30' })])]),
    );

    expect(stateOf(result, 'A')).toMatchObject({ state: 'present', lateTime: null });
    expect(stateOf(result, 'B')).toMatchObject({ state: 'late', lateTime: '21:30' });
    expect(result.ready).toBe(2);
  });

  it('does not count an absent member as ready, whichever way the absence is known', () => {
    const answered = roster(team([night([answer('A', 'PRESENT'), answer('B', 'ABSENT')])]));
    const listed = roster(team([night([answer('A', 'PRESENT')], ['B'])]));

    for (const result of [answered, listed]) {
      expect(stateOf(result, 'B')?.state).toBe('absent');
      expect(result.ready).toBe(1);
    }
  });

  it('marks a member without any signup as unanswered', () => {
    const result = roster(team([night([answer('A', 'PRESENT')])]));
    expect(stateOf(result, 'B')?.state).toBe('unanswered');
    expect(result.ready).toBe(1);
  });

  it('flags a member expected by another group at the same time, on that night only', () => {
    const target = team([
      night([answer('A', 'PRESENT'), answer('B', 'PRESENT')]),
      { ...session('2026-12-18', '20:00', '23:00', 2), responses: [answer('A', 'PRESENT')] },
    ]);
    const other = group({
      id: 9,
      raidId: 11,
      name: 'Raid 20',
      members: [{ id: 7, userId: 'A', role: 'DPS' }],
      sessions: [session(WEEK, '21:00', '23:30', 5)],
    });

    const first = buildNightRoster(target, target.sessions[0], [target, other], players, new Map());
    const second = buildNightRoster(
      target,
      target.sessions[1],
      [target, other],
      players,
      new Map(),
    );

    expect(stateOf(first, 'A')).toMatchObject({ state: 'conflict' });
    expect(stateOf(first, 'A')?.conflict?.otherGroup.name).toBe('Raid 20');
    expect(first.ready).toBe(1);
    expect(stateOf(second, 'A')?.state).toBe('present');
  });

  it('tells whether a declared slot covers the raid night of a member', () => {
    const result = roster(
      team([night([answer('A', 'PRESENT'), answer('B', 'PRESENT')])]),
      undefined,
      new Map([['A', [slotOn(WEEK)]]]),
    );
    expect(stateOf(result, 'A')?.hasSlot).toBe(true);
    expect(stateOf(result, 'B')?.hasSlot).toBe(false);
  });

  it('lists a player outside the group who answered the raid night as a candidate', () => {
    const result = roster(
      team([night([answer('C', 'LATE', { role: 'TANK', lateTime: '21:30' })])]),
    );

    expect(result.candidates).toEqual([
      expect.objectContaining({
        userId: 'C',
        source: 'signup',
        role: 'TANK',
        lateTime: '21:30',
        assignedTo: null,
      }),
    ]);
  });

  it('lists a player whose declared slot covers the raid night as a candidate', () => {
    const result = roster(
      team([night([])]),
      undefined,
      new Map([
        ['C', [slotOn(WEEK, ['TANK'])]],
        ['D', [slotOn('2026-12-17')]],
      ]),
    );

    expect(result.candidates).toEqual([
      expect.objectContaining({ userId: 'C', source: 'slot', role: 'TANK', lateTime: null }),
    ]);
  });

  it('proposes the role of the character when the slot declares it, or no role at all', () => {
    const result = roster(
      team([night([])]),
      undefined,
      new Map([
        ['C', [slotOn(WEEK, ['DPS', 'HEALER'])]],
        ['D', [slotOn(WEEK, [])]],
      ]),
    );
    expect(result.candidates.map(({ userId, role }) => [userId, role])).toEqual([
      ['C', 'HEALER'],
      ['D', 'DPS'],
    ]);
  });

  it('lets an « absent » answer win over a declared slot', () => {
    const result = roster(
      team([night([answer('C', 'ABSENT')])]),
      undefined,
      new Map([['C', [slotOn(WEEK)]]]),
    );
    expect(result.candidates).toEqual([]);
  });

  it('names an answer once, even when a slot covers the night too', () => {
    const result = roster(
      team([night([answer('C', 'PRESENT')])]),
      undefined,
      new Map([['C', [slotOn(WEEK)]]]),
    );
    expect(result.candidates.map(({ userId, source }) => [userId, source])).toEqual([
      ['C', 'signup'],
    ]);
  });

  it('never lists a member of the group among the candidates', () => {
    const result = roster(
      team([night([answer('A', 'PRESENT')])]),
      undefined,
      new Map([['B', [slotOn(WEEK)]]]),
    );
    expect(result.candidates).toEqual([]);
  });

  it('shows where a candidate is already assigned, after the free ones', () => {
    const target = team([night([answer('C', 'PRESENT'), answer('D', 'PRESENT')])]);
    const other = group({
      id: 2,
      name: 'Groupe 2',
      members: [{ id: 5, userId: 'C', role: 'HEALER' }],
    });

    const result = roster(target, [target, other]);

    expect(result.candidates.map(({ userId }) => userId)).toEqual(['D', 'C']);
    expect(result.candidates[1].assignedTo?.name).toBe('Groupe 2');
  });

  it('keeps a candidate whose account has no character left in the guild', () => {
    const result = roster(team([night([answer('Z', 'PRESENT', { role: 'HEALER' })])]));
    expect(result.candidates).toEqual([
      expect.objectContaining({ userId: 'Z', player: undefined, role: 'HEALER' }),
    ]);
  });
});

describe('availableCountOn', () => {
  it('counts the players who declared a raid slot that day, once each', () => {
    const slot = (date: string) => ({ date, startTime: '20:00', endTime: '23:00', roles: [] });
    const slots = new Map([
      ['A', [slot(WEEK), slot(WEEK)]],
      ['B', [slot(WEEK)]],
      ['C', [slot('2026-12-17')]],
    ]);

    expect(availableCountOn(WEEK, slots)).toBe(2);
    expect(availableCountOn('2026-12-17', slots)).toBe(1);
    expect(availableCountOn('2026-12-18', slots)).toBe(0);
  });
});

describe('defaultSession', () => {
  const nights = [session(WEEK, '20:00', '23:00', 1), session('2026-12-18', '20:00', '23:00', 2)];

  it('opens on the next raid night to come', () => {
    expect(defaultSession(nights, '2026-12-14')?.id).toBe(1);
    expect(defaultSession(nights, '2026-12-17')?.id).toBe(2);
    expect(defaultSession(nights, '2026-12-18')?.id).toBe(2);
  });

  it('opens on the last raid night once the week is over', () => {
    expect(defaultSession(nights, '2026-12-25')?.id).toBe(2);
  });

  it('has nothing to open for a group without raid night', () => {
    expect(defaultSession([], '2026-12-14')).toBeNull();
  });
});

describe('nextGroupName', () => {
  it('proposes the first free number for the raid', () => {
    const groups = [
      group({ id: 1, name: 'Groupe 1' }),
      group({ id: 2, name: 'groupe 3' }),
      group({ id: 3, raidId: 11, name: 'Groupe 2' }),
    ];
    expect(nextGroupName(groups, 10, 'Groupe')).toBe('Groupe 2');
    expect(nextGroupName(groups, 11, 'Groupe')).toBe('Groupe 1');
    expect(nextGroupName([], 10, 'Group')).toBe('Group 1');
  });
});

describe('readApiError', () => {
  it('reads the error body that apiClient rejects with', () => {
    const body = {
      error: 'already_assigned',
      message: 'Already',
      errors: [{ groupId: 1, groupName: 'Groupe 1' }],
    };
    expect(readApiError(body)).toEqual({
      code: 'already_assigned',
      message: 'Already',
      assignedGroupName: 'Groupe 1',
    });
    expect(readApiError({ error: 'name_taken', message: 'Taken' })).toMatchObject({
      code: 'name_taken',
      assignedGroupName: null,
    });
  });

  it('reads a raw axios error as well', () => {
    const error = {
      response: {
        data: {
          error: 'already_assigned',
          message: 'Already',
          errors: [{ groupName: 'Groupe 1' }],
        },
      },
    };
    expect(readApiError(error)).toEqual({
      code: 'already_assigned',
      message: 'Already',
      assignedGroupName: 'Groupe 1',
    });
  });

  it('falls back on the error message without an API answer', () => {
    expect(readApiError(new Error('Network Error'))).toEqual({
      code: null,
      message: 'Network Error',
      assignedGroupName: null,
    });
  });
});

describe('toRaidGroup', () => {
  const dto = {
    id: 1,
    realmId: 3,
    raidId: 10,
    weekStart: '2026-12-16',
    weekEnd: '2026-12-22',
    closed: false,
    name: 'Groupe 1',
    note: null,
    raid: { id: 10, name: 'Raid A', maxPlayers: 40, image_button_small: null },
    members: [],
  };
  const local = (value: string) => dayjs(value).toISOString();

  it('turns the calendar events of a group into local raid nights', () => {
    const [night] = toRaidGroup({
      ...dto,
      events: [
        {
          id: 7,
          title: 'Raid A — Groupe 1',
          startTime: local('2026-12-16T20:00'),
          endTime: local('2026-12-16T23:00'),
          status: 'SCHEDULED',
          absentUserIds: ['B'],
        },
      ],
    }).sessions;

    expect(night).toEqual({
      id: 7,
      title: 'Raid A — Groupe 1',
      date: '2026-12-16',
      startTime: '20:00',
      endTime: '23:00',
      absentUserIds: ['B'],
      responses: [],
    });
  });

  it('carries the answers to the raid night, members and candidates alike', () => {
    const answer = {
      userId: 'C',
      characterId: 4,
      status: 'LATE',
      role: 'TANK',
      lateTime: '21:30',
      isMember: false,
    };
    const [night] = toRaidGroup({
      ...dto,
      events: [
        {
          id: 7,
          title: 'Raid A — Groupe 1',
          startTime: local('2026-12-16T20:00'),
          endTime: local('2026-12-16T23:00'),
          status: 'SCHEDULED',
          absentUserIds: [],
          responses: [answer],
        },
      ],
    }).sessions;

    expect(night.responses).toEqual([answer]);
  });

  it('leaves out a cancelled raid night: nobody has to be available for it', () => {
    const event = {
      id: 8,
      title: 'Annulée',
      startTime: local('2026-12-18T20:00'),
      endTime: local('2026-12-18T23:00'),
      absentUserIds: [],
    };
    const group = toRaidGroup({
      ...dto,
      events: [
        { ...event, status: 'CANCELLED' },
        { ...event, id: 9, status: 'COMPLETED' },
      ],
    });

    expect(group.sessions.map((night) => night.id)).toEqual([9]);
  });
});
