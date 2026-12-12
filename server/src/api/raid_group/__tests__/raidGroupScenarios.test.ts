import {
  InvalidWeekStartError,
  RaidGroupFullError,
  RaidGroupMemberAlreadyAssignedError,
  RaidGroupMemberAlreadyInGroupError,
  RaidGroupMemberNotFoundError,
  RaidGroupMemberNotInRealmError,
  RaidGroupNameTakenError,
  RaidGroupNotFoundError,
  RaidNotAvailableError,
  RaidSessionNotFoundError,
  RaidSessionOutsideWeekError,
  RaidSessionOverlapError,
  RaidWeekClosedError,
} from '../raid_group.errors';
import { parseDay } from '../raid_group.week';
import {
  addGroupMember,
  addGroupSession,
  createGroup,
  getGroup,
  listGroups,
  removeGroup,
  removeGroupMember,
  removeGroupSession,
  updateGroup,
  updateGroupMemberRole,
  updateGroupSession,
} from '../usecases';
import { createFakeRepository, uniqueViolation } from './fakeRepository';

type Fake = ReturnType<typeof createFakeRepository>;

const state = vi.hoisted(() => ({
  fake: null as unknown as { repository: Record<string, unknown> },
}));
const getRealmUserRole = vi.hoisted(() => vi.fn());

vi.mock('../raid_group.repository', () => ({
  default: new Proxy(
    {},
    {
      get:
        (_target, method: string) =>
        (...args: unknown[]) =>
          (state.fake.repository[method] as (...a: unknown[]) => unknown)(...args),
    },
  ),
}));

vi.mock('../../realm/realm.repository', () => ({
  default: { getRealmUserRole: (...a: unknown[]) => getRealmUserRole(...a) },
}));

const REALM = 3;
const OTHER_REALM = 4;
const RAID_A = 10;
const RAID_B = 11;
const RAID_UPCOMING = 12;
const RAID_RETAIL = 13;
const RAID_TEN = 14;

/** Samedi 12 décembre 2026 : la semaine en cours a commencé le mercredi 9. */
const NOW = new Date('2026-12-12T10:00:00Z');
const day = (value: string) => parseDay(value) as Date;
const WEEK = day('2026-12-16');
const NEXT_WEEK = day('2026-12-23');

let fake: Fake;

function names(group: { members: Array<{ userId: string }> }) {
  return group.members.map((member) => member.userId).sort();
}

async function newGroup(raidId = RAID_A, weekStart = WEEK, name?: string, realmId = REALM) {
  return createGroup({ realmId, raidId, weekStart, name, createdBy: 'officer' });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);

  fake = createFakeRepository();
  state.fake = fake as unknown as typeof state.fake;
  fake.seedRealm(REALM, 'forever');
  fake.seedRealm(OTHER_REALM, 'forever');
  fake.seedRaid({ id: RAID_A, gameVersion: 'forever', status: 'released', maxPlayers: 40 });
  fake.seedRaid({ id: RAID_B, gameVersion: 'forever', status: 'released', maxPlayers: 40 });
  fake.seedRaid({ id: RAID_UPCOMING, gameVersion: 'forever', status: 'upcoming', maxPlayers: 40 });
  fake.seedRaid({ id: RAID_RETAIL, gameVersion: 'retail', status: 'released', maxPlayers: null });
  fake.seedRaid({ id: RAID_TEN, gameVersion: 'forever', status: 'released', maxPlayers: 2 });

  getRealmUserRole.mockReset().mockResolvedValue('member');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('creating groups for a raid and a week', () => {
  it('names groups « Groupe 1 », « Groupe 2 » when no name is given', async () => {
    const first = await newGroup();
    const second = await newGroup();

    expect(first).toMatchObject({
      name: 'Groupe 1',
      raidId: RAID_A,
      weekStart: '2026-12-16',
      weekEnd: '2026-12-22',
      closed: false,
      members: [],
      sessions: [],
    });
    expect(second.name).toBe('Groupe 2');
  });

  it('reuses the first free number after a deletion', async () => {
    const first = await newGroup();
    await newGroup();
    await removeGroup(first.id);
    expect((await newGroup()).name).toBe('Groupe 1');
  });

  it('numbers groups per raid and per week', async () => {
    await newGroup(RAID_A, WEEK);
    expect((await newGroup(RAID_B, WEEK)).name).toBe('Groupe 1');
    expect((await newGroup(RAID_A, NEXT_WEEK)).name).toBe('Groupe 1');
  });

  it('refuses a name already taken for this raid and week, whatever the case', async () => {
    await newGroup(RAID_A, WEEK, 'Roster A');
    await expect(newGroup(RAID_A, WEEK, 'roster a')).rejects.toBeInstanceOf(
      RaidGroupNameTakenError,
    );
    await expect(newGroup(RAID_B, WEEK, 'Roster A')).resolves.toMatchObject({ name: 'Roster A' });
  });

  it('turns a name created at the same time by another officer into a conflict', async () => {
    vi.spyOn(fake.repository, 'create').mockRejectedValueOnce(uniqueViolation());
    await expect(newGroup()).rejects.toBeInstanceOf(RaidGroupNameTakenError);
  });

  it.each([
    ['a raid of another game version', RAID_RETAIL],
    ['a raid that is not released yet', RAID_UPCOMING],
    ['an unknown raid', 999],
  ])('refuses %s', async (_label: string, raidId: number) => {
    await expect(newGroup(raidId)).rejects.toBeInstanceOf(RaidNotAvailableError);
  });

  it('refuses an unknown realm', async () => {
    await expect(newGroup(RAID_A, WEEK, undefined, 999)).rejects.toBeInstanceOf(
      RaidNotAvailableError,
    );
  });

  it('refuses a week that does not start on the weekly reset', async () => {
    await expect(newGroup(RAID_A, day('2026-12-14'))).rejects.toBeInstanceOf(InvalidWeekStartError);
    await expect(
      listGroups({ realmId: REALM, weekStart: day('2026-12-14') }),
    ).rejects.toBeInstanceOf(InvalidWeekStartError);
  });

  it('accepts the current week and refuses a week that is over', async () => {
    await expect(newGroup(RAID_A, day('2026-12-09'))).resolves.toMatchObject({ closed: false });
    await expect(newGroup(RAID_A, day('2026-12-02'))).rejects.toBeInstanceOf(RaidWeekClosedError);
  });

  it('lists the groups of a week, filtered by raid on demand', async () => {
    await newGroup(RAID_A, WEEK);
    await newGroup(RAID_A, WEEK);
    await newGroup(RAID_B, WEEK);
    await newGroup(RAID_A, NEXT_WEEK);
    await newGroup(RAID_A, WEEK, undefined, OTHER_REALM);

    expect(await listGroups({ realmId: REALM, weekStart: WEEK })).toHaveLength(3);
    expect(await listGroups({ realmId: REALM, weekStart: WEEK, raidId: RAID_A })).toHaveLength(2);
    expect(await listGroups({ realmId: REALM, weekStart: NEXT_WEEK })).toHaveLength(1);
  });

  it('renames a group and refuses a name already used by another one', async () => {
    const first = await newGroup();
    await newGroup();

    await expect(updateGroup(first.id, { name: 'Main', note: 'Progress' })).resolves.toMatchObject({
      name: 'Main',
      note: 'Progress',
    });
    await expect(updateGroup(first.id, { name: 'groupe 2' })).rejects.toBeInstanceOf(
      RaidGroupNameTakenError,
    );
    await expect(updateGroup(first.id, { name: 'Main' })).resolves.toMatchObject({ name: 'Main' });
    await expect(updateGroup(first.id, { note: '' })).resolves.toMatchObject({ note: null });
  });

  it('answers 404 for an unknown group', async () => {
    await expect(getGroup(999)).rejects.toBeInstanceOf(RaidGroupNotFoundError);
    await expect(updateGroup(999, { name: 'x' })).rejects.toBeInstanceOf(RaidGroupNotFoundError);
    await expect(removeGroup(999)).rejects.toBeInstanceOf(RaidGroupNotFoundError);
  });
});

describe('several sessions for the same group', () => {
  it('plans three evenings for one group, with the same players in each', async () => {
    const group = await newGroup();
    for (const player of ['A', 'B', 'C']) await addGroupMember(group.id, player, 'DPS');

    await addGroupSession(group.id, {
      date: day('2026-12-21'),
      startTime: '20:00',
      endTime: '23:00',
    });
    await addGroupSession(group.id, {
      date: day('2026-12-16'),
      startTime: '20:00',
      endTime: '23:00',
    });
    const planned = await addGroupSession(group.id, {
      date: day('2026-12-18'),
      startTime: '20:00',
      endTime: '23:00',
    });

    expect(planned.sessions.map((session) => session.date)).toEqual([
      '2026-12-16',
      '2026-12-18',
      '2026-12-21',
    ]);
    expect(names(planned)).toEqual(['A', 'B', 'C']);
    expect(await listGroups({ realmId: REALM, weekStart: WEEK, raidId: RAID_A })).toHaveLength(1);
  });

  it('accepts two sessions the same day when they do not overlap', async () => {
    const group = await newGroup();
    await addGroupSession(group.id, { date: WEEK, startTime: '14:00', endTime: '17:00' });
    const planned = await addGroupSession(group.id, {
      date: WEEK,
      startTime: '20:00',
      endTime: '23:00',
    });
    expect(planned.sessions).toHaveLength(2);
  });

  it.each([
    ['the day before the week', '2026-12-15'],
    ['the day of the next reset', '2026-12-23'],
  ])('refuses a session on %s', async (_label: string, date: string) => {
    const group = await newGroup();
    await expect(
      addGroupSession(group.id, { date: day(date), startTime: '20:00', endTime: '23:00' }),
    ).rejects.toBeInstanceOf(RaidSessionOutsideWeekError);
  });

  it('refuses a session that overlaps another one of the group', async () => {
    const group = await newGroup();
    await addGroupSession(group.id, { date: WEEK, startTime: '20:00', endTime: '23:00' });

    await expect(
      addGroupSession(group.id, { date: WEEK, startTime: '22:00', endTime: '23:30' }),
    ).rejects.toBeInstanceOf(RaidSessionOverlapError);
    await expect(
      addGroupSession(group.id, { date: WEEK, startTime: '20:00', endTime: '23:00' }),
    ).rejects.toBeInstanceOf(RaidSessionOverlapError);
    expect(fake.sessionCount()).toBe(1);
  });

  it('refuses a session overlapping the end of a late-night one', async () => {
    const group = await newGroup();
    await addGroupSession(group.id, { date: WEEK, startTime: '21:00', endTime: '01:00' });
    await expect(
      addGroupSession(group.id, { date: day('2026-12-17'), startTime: '00:30', endTime: '02:00' }),
    ).rejects.toBeInstanceOf(RaidSessionOverlapError);
  });

  it('lets two groups of the same raid play at the same time', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupSession(first.id, { date: WEEK, startTime: '20:00', endTime: '23:00' });
    await expect(
      addGroupSession(second.id, { date: WEEK, startTime: '20:00', endTime: '23:00' }),
    ).resolves.toMatchObject({ sessions: [{ date: '2026-12-16' }] });
  });

  it('moves a session, checks it against the others and not against itself', async () => {
    const group = await newGroup();
    const one = await addGroupSession(group.id, {
      date: WEEK,
      startTime: '20:00',
      endTime: '23:00',
    });
    const two = await addGroupSession(group.id, {
      date: day('2026-12-18'),
      startTime: '20:00',
      endTime: '23:00',
    });
    const [first] = one.sessions;
    const second = two.sessions[1];

    await expect(
      updateGroupSession(group.id, first.id, { date: WEEK, startTime: '20:30', endTime: '23:30' }),
    ).resolves.toMatchObject({ sessions: [{ startTime: '20:30', endTime: '23:30' }, {}] });
    await expect(
      updateGroupSession(group.id, second.id, { date: WEEK, startTime: '21:00', endTime: '22:00' }),
    ).rejects.toBeInstanceOf(RaidSessionOverlapError);
    await expect(
      updateGroupSession(group.id, second.id, {
        date: day('2026-12-30'),
        startTime: '20:00',
        endTime: '23:00',
      }),
    ).rejects.toBeInstanceOf(RaidSessionOutsideWeekError);
  });

  it('removes a session without touching the players', async () => {
    const group = await newGroup();
    await addGroupMember(group.id, 'A', 'TANK');
    const planned = await addGroupSession(group.id, {
      date: WEEK,
      startTime: '20:00',
      endTime: '23:00',
    });

    const after = await removeGroupSession(group.id, planned.sessions[0].id);
    expect(after.sessions).toEqual([]);
    expect(names(after)).toEqual(['A']);
  });

  it('answers 404 for a session of another group', async () => {
    const first = await newGroup();
    const second = await newGroup();
    const planned = await addGroupSession(first.id, {
      date: WEEK,
      startTime: '20:00',
      endTime: '23:00',
    });
    const sessionId = planned.sessions[0].id;

    await expect(removeGroupSession(second.id, sessionId)).rejects.toBeInstanceOf(
      RaidSessionNotFoundError,
    );
    await expect(
      updateGroupSession(second.id, sessionId, {
        date: WEEK,
        startTime: '18:00',
        endTime: '19:00',
      }),
    ).rejects.toBeInstanceOf(RaidSessionNotFoundError);
    expect(fake.sessionCount()).toBe(1);
  });
});

describe('weekly lock: one group per player, per raid and per week', () => {
  it('refuses a player already assigned to another group of the same raid', async () => {
    const first = await newGroup();
    const second = await newGroup();
    for (const player of ['A', 'B', 'C']) await addGroupMember(first.id, player, 'DPS');

    const error = await addGroupMember(second.id, 'A', 'DPS').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RaidGroupMemberAlreadyAssignedError);
    expect(error).toMatchObject({
      statusCode: 409,
      code: 'already_assigned',
      errors: [{ groupId: first.id, groupName: 'Groupe 1' }],
    });
    await addGroupMember(second.id, 'D', 'DPS');
    await addGroupMember(second.id, 'E', 'HEALER');
    expect(names(await getGroup(first.id))).toEqual(['A', 'B', 'C']);
    expect(names(await getGroup(second.id))).toEqual(['D', 'E']);
  });

  it('refuses the same player twice in one group', async () => {
    const group = await newGroup();
    await addGroupMember(group.id, 'A', 'DPS');
    const error = await addGroupMember(group.id, 'A', 'TANK').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RaidGroupMemberAlreadyInGroupError);
    expect(error).toMatchObject({ statusCode: 409, code: 'already_in_group' });
    expect(fake.memberCount()).toBe(1);
  });

  it('keeps a player in every session of their group', async () => {
    const group = await newGroup();
    await addGroupMember(group.id, 'A', 'DPS');
    await addGroupSession(group.id, { date: WEEK, startTime: '20:00', endTime: '23:00' });
    const planned = await addGroupSession(group.id, {
      date: day('2026-12-18'),
      startTime: '20:00',
      endTime: '23:00',
    });

    expect(planned.sessions).toHaveLength(2);
    expect(names(planned)).toEqual(['A']);
    expect(fake.memberCount()).toBe(1);
  });

  it('lets a player join another raid the same week', async () => {
    const raidA = await newGroup(RAID_A);
    const raidB = await newGroup(RAID_B);
    await addGroupMember(raidA.id, 'A', 'DPS');
    await expect(addGroupMember(raidB.id, 'A', 'DPS')).resolves.toMatchObject({
      members: [{ userId: 'A' }],
    });
  });

  it('renews the assignment at the weekly reset', async () => {
    const thisWeek = await newGroup(RAID_A, WEEK);
    await newGroup(RAID_A, NEXT_WEEK);
    const nextWeekSecond = await newGroup(RAID_A, NEXT_WEEK);
    await addGroupMember(thisWeek.id, 'A', 'DPS');

    await expect(addGroupMember(nextWeekSecond.id, 'A', 'DPS')).resolves.toMatchObject({
      name: 'Groupe 2',
      members: [{ userId: 'A' }],
    });
    expect(await listGroups({ realmId: REALM, weekStart: NEXT_WEEK })).toHaveLength(2);
    expect(names(await getGroup(thisWeek.id))).toEqual(['A']);
  });

  it('keeps guilds apart: the same account can raid with another guild', async () => {
    const here = await newGroup(RAID_A, WEEK, undefined, REALM);
    const there = await newGroup(RAID_A, WEEK, undefined, OTHER_REALM);
    await addGroupMember(here.id, 'A', 'DPS');
    await expect(addGroupMember(there.id, 'A', 'DPS')).resolves.toBeDefined();
  });

  it('reports the winning group when two officers assign the same player at once', async () => {
    const first = await newGroup();
    const second = await newGroup();
    // L'autre requête passe entre la vérification et l'écriture.
    const addMember = fake.repository.addMember.bind(fake.repository);
    vi.spyOn(fake.repository, 'addMember').mockImplementationOnce(async (group, userId, role) => {
      const winner = (await fake.repository.findById(first.id)) as NonNullable<
        Awaited<ReturnType<typeof fake.repository.findById>>
      >;
      await addMember(winner, userId, 'TANK');
      return addMember(group, userId, role);
    });

    const error = await addGroupMember(second.id, 'A', 'DPS').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RaidGroupMemberAlreadyAssignedError);
    expect(error).toMatchObject({ errors: [{ groupId: first.id, groupName: 'Groupe 1' }] });
    expect(fake.memberCount()).toBe(1);
  });

  it('answers 404 for an account without any role in the guild, before writing', async () => {
    const group = await newGroup();
    getRealmUserRole.mockResolvedValueOnce(null);

    const error = await addGroupMember(group.id, 'stranger', 'DPS').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RaidGroupMemberNotInRealmError);
    expect(error).toMatchObject({ statusCode: 404 });
    expect(getRealmUserRole).toHaveBeenCalledWith(REALM, 'stranger');
    expect(fake.memberCount()).toBe(0);
  });

  it('refuses a player beyond the size of the raid', async () => {
    const group = await newGroup(RAID_TEN);
    await addGroupMember(group.id, 'A', 'TANK');
    await addGroupMember(group.id, 'B', 'HEALER');

    const error = await addGroupMember(group.id, 'C', 'DPS').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RaidGroupFullError);
    expect(error).toMatchObject({ statusCode: 409, code: 'group_full' });
  });

  it('changes the role of a member, only inside their group', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');

    await expect(updateGroupMemberRole(first.id, 'A', 'HEALER')).resolves.toMatchObject({
      members: [{ userId: 'A', role: 'HEALER' }],
    });
    await expect(updateGroupMemberRole(second.id, 'A', 'TANK')).rejects.toBeInstanceOf(
      RaidGroupMemberNotFoundError,
    );
  });
});

describe('moving, removing and deleting before the reset', () => {
  it('moves a player on explicit request: out of the old group, then into the new one', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');
    await addGroupMember(first.id, 'B', 'DPS');

    const moved = await addGroupMember(second.id, 'A', 'TANK', { move: true });

    expect(moved.members).toMatchObject([{ userId: 'A', role: 'TANK' }]);
    expect(names(await getGroup(first.id))).toEqual(['B']);
    expect(fake.memberCount()).toBe(2);
  });

  it('treats a move of a free player as a plain assignment', async () => {
    const group = await newGroup();
    await expect(addGroupMember(group.id, 'A', 'DPS', { move: true })).resolves.toMatchObject({
      members: [{ userId: 'A' }],
    });
  });

  it('leaves the player where they are when the target group is full', async () => {
    const first = await newGroup(RAID_TEN);
    const second = await newGroup(RAID_TEN);
    await addGroupMember(first.id, 'A', 'DPS');
    await addGroupMember(second.id, 'B', 'DPS');
    await addGroupMember(second.id, 'C', 'DPS');

    await expect(addGroupMember(second.id, 'A', 'DPS', { move: true })).rejects.toBeInstanceOf(
      RaidGroupFullError,
    );
    expect(names(await getGroup(first.id))).toEqual(['A']);
  });

  it('does not move a player to the group they are already in', async () => {
    const group = await newGroup();
    await addGroupMember(group.id, 'A', 'DPS');
    await expect(addGroupMember(group.id, 'A', 'DPS', { move: true })).rejects.toBeInstanceOf(
      RaidGroupMemberAlreadyInGroupError,
    );
  });

  it('frees a removed player for another group of the same raid', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');

    await expect(removeGroupMember(first.id, 'A')).resolves.toMatchObject({ members: [] });
    await expect(addGroupMember(second.id, 'A', 'DPS')).resolves.toMatchObject({
      members: [{ userId: 'A' }],
    });
  });

  it('answers 404 when removing a player who is not in the group', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');

    await expect(removeGroupMember(second.id, 'A')).rejects.toBeInstanceOf(
      RaidGroupMemberNotFoundError,
    );
    expect(fake.memberCount()).toBe(1);
  });

  it('frees every player and drops the sessions when a group is deleted', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');
    await addGroupMember(first.id, 'B', 'DPS');
    await addGroupSession(first.id, { date: WEEK, startTime: '20:00', endTime: '23:00' });

    await removeGroup(first.id);

    expect(fake.memberCount()).toBe(0);
    expect(fake.sessionCount()).toBe(0);
    await expect(getGroup(first.id)).rejects.toBeInstanceOf(RaidGroupNotFoundError);
    await expect(addGroupMember(second.id, 'A', 'DPS')).resolves.toBeDefined();
    await expect(addGroupMember(second.id, 'B', 'DPS')).resolves.toBeDefined();
  });
});

describe('after the weekly reset: groups become an archive', () => {
  async function archivedGroup() {
    const group = await newGroup(RAID_A, WEEK);
    const other = await newGroup(RAID_A, WEEK);
    await addGroupMember(group.id, 'A', 'DPS');
    const planned = await addGroupSession(group.id, {
      date: WEEK,
      startTime: '20:00',
      endTime: '23:00',
    });
    // Jeudi 24 décembre : la semaine du 16 est terminée depuis plus d'un jour.
    vi.setSystemTime(new Date('2026-12-24T08:00:00Z'));
    return { group, other, sessionId: planned.sessions[0].id };
  }

  it('keeps past groups readable, flagged as closed', async () => {
    const { group } = await archivedGroup();

    const [archived] = await listGroups({ realmId: REALM, weekStart: WEEK, raidId: RAID_A });
    expect(archived).toMatchObject({ id: group.id, closed: true, members: [{ userId: 'A' }] });
    expect(archived.sessions).toHaveLength(1);
    await expect(getGroup(group.id)).resolves.toMatchObject({ closed: true });
  });

  it('refuses every change on a closed week', async () => {
    const { group, other, sessionId } = await archivedGroup();
    const slot = { date: day('2026-12-18'), startTime: '20:00', endTime: '23:00' };

    const attempts = [
      () => updateGroup(group.id, { name: 'Renamed' }),
      () => removeGroup(group.id),
      () => addGroupMember(group.id, 'B', 'DPS'),
      () => addGroupMember(other.id, 'A', 'DPS', { move: true }),
      () => updateGroupMemberRole(group.id, 'A', 'TANK'),
      () => removeGroupMember(group.id, 'A'),
      () => addGroupSession(group.id, slot),
      () => updateGroupSession(group.id, sessionId, slot),
      () => removeGroupSession(group.id, sessionId),
      () => newGroup(RAID_A, WEEK),
    ];
    for (const attempt of attempts) {
      const error = await attempt().catch((e: unknown) => e);
      expect(error).toBeInstanceOf(RaidWeekClosedError);
      expect(error).toMatchObject({ statusCode: 409, code: 'week_closed' });
    }

    expect(await getGroup(group.id)).toMatchObject({
      name: 'Groupe 1',
      members: [{ userId: 'A', role: 'DPS' }],
      sessions: [{ id: sessionId, date: '2026-12-16' }],
    });
  });

  it('starts the new week empty, with every player assignable again', async () => {
    await archivedGroup();

    expect(await listGroups({ realmId: REALM, weekStart: NEXT_WEEK })).toEqual([]);
    const fresh = await newGroup(RAID_A, NEXT_WEEK);
    await expect(addGroupMember(fresh.id, 'A', 'DPS')).resolves.toMatchObject({
      name: 'Groupe 1',
      members: [{ userId: 'A' }],
    });
  });
});
