import {
  InvalidWeekStartError,
  NoGroupsToCopyError,
  RaidEventOutsideGroupWeekError,
  RaidEventReservedError,
  RaidGroupFullError,
  RaidGroupMemberAlreadyAssignedError,
  RaidGroupMemberAlreadyInGroupError,
  RaidGroupMemberNotFoundError,
  RaidGroupMemberNotInRealmError,
  RaidGroupNameTakenError,
  RaidGroupNotFoundError,
  RaidNotAvailableError,
  RaidWeekClosedError,
  RaidWeekNotEmptyError,
} from '../raid_group.errors';
import { parseDay } from '../raid_group.week';
import {
  addGroupMember,
  assertEventLinkable,
  assertSignupAllowed,
  copyPreviousWeek,
  createGroup,
  enrollGroupMembers,
  getGroup,
  listGroups,
  removeGroup,
  removeGroupMember,
  updateGroup,
  updateGroupMemberRole,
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

const syncRosterToDiscord = vi.hoisted(() => vi.fn());
vi.mock('../../event/event.service', () => ({
  default: { syncRosterToDiscord: (...a: unknown[]) => syncRosterToDiscord(...a) },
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
/** Soirées de la semaine du 16 : mercredi et vendredi, 20 h UTC. */
const EVENING = new Date('2026-12-16T20:00:00Z');
const SECOND_EVENING = new Date('2026-12-18T20:00:00Z');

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
  syncRosterToDiscord.mockReset().mockResolvedValue(undefined);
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
      events: [],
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

  it('frees every player when a group is deleted', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');
    await addGroupMember(first.id, 'B', 'DPS');

    await removeGroup(first.id);

    expect(fake.memberCount()).toBe(0);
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
    const eventId = fake.seedEvent({ realmId: REALM, raidGroupId: group.id, startTime: EVENING });
    // Jeudi 24 décembre : la semaine du 16 est terminée depuis plus d'un jour.
    vi.setSystemTime(new Date('2026-12-24T08:00:00Z'));
    return { group, other, eventId };
  }

  it('keeps past groups readable, flagged as closed', async () => {
    const { group } = await archivedGroup();

    const [archived] = await listGroups({ realmId: REALM, weekStart: WEEK, raidId: RAID_A });
    expect(archived).toMatchObject({ id: group.id, closed: true, members: [{ userId: 'A' }] });
    expect(archived.events).toHaveLength(1);
    await expect(getGroup(group.id)).resolves.toMatchObject({ closed: true });
  });

  it('refuses every change on a closed week', async () => {
    const { group, other, eventId } = await archivedGroup();

    const attempts = [
      () => updateGroup(group.id, { name: 'Renamed' }),
      () => removeGroup(group.id),
      () => addGroupMember(group.id, 'B', 'DPS'),
      () => addGroupMember(other.id, 'A', 'DPS', { move: true }),
      () => updateGroupMemberRole(group.id, 'A', 'TANK'),
      () => removeGroupMember(group.id, 'A'),
      () => assertEventLinkable(REALM, group.id, EVENING),
      () => copyPreviousWeek({ realmId: REALM, raidId: RAID_A, weekStart: WEEK, createdBy: 'o' }),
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
      events: [{ id: eventId }],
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

describe('calendar events reserved for a group', () => {
  /** Comptes A, B, C, chacun avec un personnage validé dans la guilde. */
  beforeEach(() => {
    for (const userId of ['A', 'B', 'C']) fake.seedCharacter(userId, REALM);
  });

  async function groupWith(...userIds: string[]) {
    const group = await newGroup();
    for (const userId of userIds) await addGroupMember(group.id, userId, 'DPS');
    return group;
  }
  const event = (raidGroupId: number | null, startTime = EVENING) =>
    fake.seedEvent({ realmId: REALM, raidGroupId, startTime });

  describe('linking an event to a group', () => {
    it('accepts an event during the week of the group', async () => {
      const group = await newGroup();
      await expect(assertEventLinkable(REALM, group.id, EVENING)).resolves.toBeUndefined();
    });

    it('accepts late evenings on the edges of the week, whatever the timezone', async () => {
      const group = await newGroup();
      // Mardi 15 à 23 h 30 UTC : déjà mercredi 16 à Paris.
      await assertEventLinkable(REALM, group.id, new Date('2026-12-15T23:30:00Z'));
      // Mercredi 23 à 2 h UTC : encore mardi 22 à New York.
      await assertEventLinkable(REALM, group.id, new Date('2026-12-23T02:00:00Z'));
    });

    it('refuses an event of another week', async () => {
      const group = await newGroup();
      for (const instant of ['2026-12-14T20:00:00Z', '2026-12-24T20:00:00Z']) {
        const error = await assertEventLinkable(REALM, group.id, new Date(instant)).catch(
          (e: unknown) => e,
        );
        expect(error).toBeInstanceOf(RaidEventOutsideGroupWeekError);
        expect(error).toMatchObject({ statusCode: 400, code: 'event_outside_week' });
      }
    });

    it('answers 404 for an unknown group or a group of another guild', async () => {
      const foreign = await newGroup(RAID_A, WEEK, undefined, OTHER_REALM);
      await expect(assertEventLinkable(REALM, 999, EVENING)).rejects.toBeInstanceOf(
        RaidGroupNotFoundError,
      );
      await expect(assertEventLinkable(REALM, foreign.id, EVENING)).rejects.toBeInstanceOf(
        RaidGroupNotFoundError,
      );
    });
  });

  describe('members are signed up automatically', () => {
    it('signs every member up as present, with their role in the group', async () => {
      const group = await newGroup();
      await addGroupMember(group.id, 'A', 'TANK');
      await addGroupMember(group.id, 'B', 'HEALER');
      const eventId = event(group.id);

      await expect(enrollGroupMembers(eventId, group.id)).resolves.toBe(2);
      expect(fake.signupsOf(eventId)).toEqual([
        { userId: 'A', status: 'PRESENT', role: 'TANK' },
        { userId: 'B', status: 'PRESENT', role: 'HEALER' },
      ]);
    });

    it('never overwrites an existing signup, such as a declared absence', async () => {
      const group = await groupWith('B');
      const eventId = event(group.id);
      const absent = fake.seedCharacter('A', REALM);
      await addGroupMember(group.id, 'A', 'DPS');
      // A s'était déjà déclaré absent avec un autre personnage.
      await fake.repository.removeUserSignups([eventId], 'A');
      fake.seedSignup(eventId, absent, 'ABSENT');

      // Seul B, qui n'avait aucune inscription, est inscrit.
      await expect(enrollGroupMembers(eventId, group.id)).resolves.toBe(1);
      expect(fake.signupsOf(eventId)).toEqual([
        { userId: 'A', status: 'ABSENT', role: null },
        { userId: 'B', status: 'PRESENT', role: 'DPS' },
      ]);
    });

    it('signs nobody up twice when run again', async () => {
      const group = await groupWith('A', 'B');
      const eventId = event(group.id);
      await enrollGroupMembers(eventId, group.id);

      await expect(enrollGroupMembers(eventId, group.id)).resolves.toBe(0);
      expect(fake.signupsOf(eventId)).toHaveLength(2);
    });

    it('skips a member who has no character in the guild', async () => {
      const group = await groupWith('A', 'NOCHAR');
      const eventId = event(group.id);

      await expect(enrollGroupMembers(eventId, group.id)).resolves.toBe(1);
      expect(fake.signupsOf(eventId).map((s) => s.userId)).toEqual(['A']);
    });

    it('uses the oldest character of the account', async () => {
      const group = await groupWith('A');
      fake.seedCharacter('A', REALM);
      const eventId = event(group.id);

      await enrollGroupMembers(eventId, group.id);
      expect(fake.signupsOf(eventId)).toHaveLength(1);
    });
  });

  describe('signups follow the composition of the group', () => {
    it('signs a new member up for every upcoming event of the group', async () => {
      const group = await groupWith('A');
      const first = event(group.id);
      const second = event(group.id, SECOND_EVENING);

      await addGroupMember(group.id, 'B', 'HEALER');

      for (const eventId of [first, second]) {
        expect(fake.signupsOf(eventId)).toContainEqual({
          userId: 'B',
          status: 'PRESENT',
          role: 'HEALER',
        });
      }
      expect(syncRosterToDiscord).toHaveBeenCalledWith(first);
      expect(syncRosterToDiscord).toHaveBeenCalledWith(second);
    });

    it('leaves past and cancelled events alone', async () => {
      const group = await newGroup();
      const cancelled = fake.seedEvent({
        realmId: REALM,
        raidGroupId: group.id,
        startTime: SECOND_EVENING,
        status: 'CANCELLED',
      });
      const played = event(group.id);
      // Jeudi 17 : la soirée du mercredi est passée, la semaine est encore ouverte.
      vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));

      await addGroupMember(group.id, 'A', 'DPS');

      expect(fake.signupsOf(played)).toEqual([]);
      expect(fake.signupsOf(cancelled)).toEqual([]);
    });

    it('withdraws a removed member from upcoming events, not from past ones', async () => {
      const group = await groupWith('A', 'B');
      const played = event(group.id);
      const upcoming = event(group.id, SECOND_EVENING);
      await enrollGroupMembers(played, group.id);
      await enrollGroupMembers(upcoming, group.id);
      vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));

      await removeGroupMember(group.id, 'A');

      expect(fake.signupsOf(played).map((s) => s.userId)).toEqual(['A', 'B']);
      expect(fake.signupsOf(upcoming).map((s) => s.userId)).toEqual(['B']);
    });

    it('moves the signups along with a moved player', async () => {
      const first = await groupWith('A');
      const second = await newGroup();
      const firstEvent = event(first.id);
      const secondEvent = event(second.id, SECOND_EVENING);
      await enrollGroupMembers(firstEvent, first.id);

      await addGroupMember(second.id, 'A', 'TANK', { move: true });

      expect(fake.signupsOf(firstEvent)).toEqual([]);
      expect(fake.signupsOf(secondEvent)).toEqual([
        { userId: 'A', status: 'PRESENT', role: 'TANK' },
      ]);
    });

    it('applies a role change to the upcoming signups', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      await enrollGroupMembers(eventId, group.id);

      await updateGroupMemberRole(group.id, 'A', 'HEALER');

      expect(fake.signupsOf(eventId)).toEqual([{ userId: 'A', status: 'PRESENT', role: 'HEALER' }]);
    });

    it('keeps the assignment when the Discord announcement cannot be refreshed', async () => {
      const group = await newGroup();
      event(group.id);
      syncRosterToDiscord.mockRejectedValue(new Error('discord down'));
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(addGroupMember(group.id, 'A', 'DPS')).resolves.toMatchObject({
        members: [{ userId: 'A' }],
      });
      await vi.waitFor(() => expect(logged).toHaveBeenCalled());
    });
  });

  describe('who can sign up', () => {
    it('lets a member of the group sign up, with the role the group gives them', async () => {
      const group = await newGroup();
      await addGroupMember(group.id, 'A', 'HEALER');
      await expect(assertSignupAllowed(event(group.id), 'A')).resolves.toBe('HEALER');
    });

    it('lets a player of no group answer, as a candidate without any group role', async () => {
      const group = await groupWith('A');
      await expect(assertSignupAllowed(event(group.id), 'B')).resolves.toBeNull();
    });

    it('lets a member of another group of the same raid answer as a candidate', async () => {
      const first = await groupWith('A');
      await groupWith('B');
      await expect(assertSignupAllowed(event(first.id), 'B')).resolves.toBeNull();
    });

    it('still refuses a player of no group on request, naming the group', async () => {
      const group = await groupWith('A');
      const error = await assertSignupAllowed(event(group.id), 'B', { membersOnly: true }).catch(
        (e: unknown) => e,
      );

      expect(error).toBeInstanceOf(RaidEventReservedError);
      expect(error).toMatchObject({
        statusCode: 403,
        code: 'event_reserved',
        errors: [{ groupId: group.id, groupName: 'Groupe 1' }],
      });
    });

    it('keeps giving a member their group role when only members are accepted', async () => {
      const group = await newGroup();
      await addGroupMember(group.id, 'A', 'HEALER');
      await expect(assertSignupAllowed(event(group.id), 'A', { membersOnly: true })).resolves.toBe(
        'HEALER',
      );
    });

    it('refuses a character that belongs to no account', async () => {
      const group = await groupWith('A');
      await expect(assertSignupAllowed(event(group.id), null)).rejects.toBeInstanceOf(
        RaidEventReservedError,
      );
    });

    it('leaves an event without group open to everyone', async () => {
      await expect(assertSignupAllowed(event(null), 'B')).resolves.toBeNull();
      await expect(assertSignupAllowed(event(null), null)).resolves.toBeNull();
    });

    it('reopens the events of a deleted group, and keeps their signups', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      await enrollGroupMembers(eventId, group.id);

      await removeGroup(group.id);

      expect(fake.eventGroupId(eventId)).toBeNull();
      expect(fake.signupsOf(eventId).map((s) => s.userId)).toEqual(['A']);
      await expect(assertSignupAllowed(eventId, 'B')).resolves.toBeNull();
    });
  });

  it('shows the events of a group, with who declared an absence', async () => {
    const group = await groupWith('A', 'B');
    const eventId = event(group.id);
    await enrollGroupMembers(eventId, group.id);
    await fake.repository.removeUserSignups([eventId], 'B');
    fake.seedSignup(eventId, fake.seedCharacter('B', REALM), 'ABSENT');

    const view = await getGroup(group.id);
    expect(view.events).toEqual([
      {
        id: eventId,
        title: `Soirée ${eventId}`,
        startTime: '2026-12-16T20:00:00.000Z',
        endTime: '2026-12-16T23:00:00.000Z',
        status: 'SCHEDULED',
        absentUserIds: ['B'],
        responses: [
          expect.objectContaining({ userId: 'A', status: 'PRESENT', role: 'DPS', isMember: true }),
          expect.objectContaining({ userId: 'B', status: 'ABSENT', isMember: true }),
        ],
      },
    ]);
  });

  describe('candidates: players of no group who answered an event of the group', () => {
    it('lists them apart from the members, with the role and the time they announced', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      await enrollGroupMembers(eventId, group.id);
      const characterOfB = fake.seedCharacter('B', REALM);
      fake.seedSignup(eventId, characterOfB, 'LATE', 'TANK', '21:30');

      const [night] = (await getGroup(group.id)).events;

      expect(night.responses).toContainEqual({
        userId: 'B',
        characterId: characterOfB,
        status: 'LATE',
        role: 'TANK',
        lateTime: '21:30',
        isMember: false,
      });
      expect(night.responses.filter((r) => r.isMember).map((r) => r.userId)).toEqual(['A']);
    });

    it('does not count a candidate who is absent among the absent members', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      fake.seedSignup(eventId, fake.seedCharacter('B', REALM), 'ABSENT');

      const [night] = (await getGroup(group.id)).events;

      expect(night.absentUserIds).toEqual([]);
      expect(night.responses).toContainEqual(
        expect.objectContaining({ userId: 'B', status: 'ABSENT', isMember: false }),
      );
    });

    it('ignores a character that belongs to no account', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      fake.seedSignup(eventId, fake.seedCharacter(null, REALM), 'PRESENT');

      const [night] = (await getGroup(group.id)).events;
      expect(night.responses).toEqual([]);
    });

    it('keeps the answer of a candidate added to the group, with the role of the group', async () => {
      const group = await groupWith('A');
      const eventId = event(group.id);
      fake.seedSignup(eventId, fake.seedCharacter('B', REALM), 'LATE', 'TANK', '21:30');

      const view = await addGroupMember(group.id, 'B', 'HEALER');

      expect(fake.signupsOf(eventId)).toContainEqual({
        userId: 'B',
        status: 'LATE',
        role: 'HEALER',
      });
      expect(view.events[0].responses).toContainEqual(
        expect.objectContaining({ userId: 'B', status: 'LATE', lateTime: '21:30', isMember: true }),
      );
    });

    it('assigns a candidate to one group only, whatever the events they answered', async () => {
      const first = await groupWith('A');
      const second = await newGroup();
      fake.seedSignup(event(first.id), fake.seedCharacter('B', REALM), 'PRESENT', 'DPS');
      fake.seedSignup(event(second.id, SECOND_EVENING), fake.seedCharacter('B', REALM), 'PRESENT');

      await addGroupMember(first.id, 'B', 'DPS');

      await expect(addGroupMember(second.id, 'B', 'DPS')).rejects.toBeInstanceOf(
        RaidGroupMemberAlreadyAssignedError,
      );
    });

    it('withdraws a removed member instead of leaving them as a candidate', async () => {
      const group = await groupWith('A', 'B');
      const eventId = event(group.id);
      await enrollGroupMembers(eventId, group.id);

      const view = await removeGroupMember(group.id, 'B');

      expect(view.events[0].responses.map((r) => r.userId)).toEqual(['A']);
    });
  });
});

describe('taking over the groups of the previous week', () => {
  const copy = (weekStart = NEXT_WEEK, raidId = RAID_A) =>
    copyPreviousWeek({ realmId: REALM, raidId, weekStart, createdBy: 'officer' });

  beforeEach(() => {
    for (const userId of ['A', 'B', 'C']) fake.seedCharacter(userId, REALM);
  });

  it('copies names, notes, members and roles, not the events', async () => {
    const first = await newGroup();
    const second = await newGroup();
    await updateGroup(first.id, { note: 'Farm' });
    await addGroupMember(first.id, 'A', 'TANK');
    await addGroupMember(first.id, 'B', 'HEALER');
    await addGroupMember(second.id, 'C', 'DPS');
    fake.seedEvent({ realmId: REALM, raidGroupId: first.id, startTime: EVENING });

    const copied = await copy();

    expect(copied).toMatchObject([
      {
        name: 'Groupe 1',
        note: 'Farm',
        weekStart: '2026-12-23',
        members: [
          { userId: 'A', role: 'TANK' },
          { userId: 'B', role: 'HEALER' },
        ],
        events: [],
      },
      { name: 'Groupe 2', members: [{ userId: 'C', role: 'DPS' }], events: [] },
    ]);
    // La semaine source est intacte.
    expect(await listGroups({ realmId: REALM, weekStart: WEEK })).toHaveLength(2);
  });

  it('leaves out the players who left the guild', async () => {
    const group = await newGroup();
    await addGroupMember(group.id, 'A', 'DPS');
    await addGroupMember(group.id, 'GONE', 'DPS');

    const [copied] = await copy();
    expect(names(copied)).toEqual(['A']);
  });

  it('only copies the requested raid', async () => {
    await newGroup(RAID_A);
    await newGroup(RAID_B);

    await copy();
    expect(await listGroups({ realmId: REALM, weekStart: NEXT_WEEK })).toMatchObject([
      { raidId: RAID_A },
    ]);
  });

  it('refuses a week that already has groups for this raid', async () => {
    await newGroup();
    await newGroup(RAID_A, NEXT_WEEK);

    const error = await copy().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RaidWeekNotEmptyError);
    expect(error).toMatchObject({ statusCode: 409, code: 'week_not_empty' });
  });

  it('answers 404 when the previous week has no group for this raid', async () => {
    await newGroup(RAID_B);

    const error = await copy().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(NoGroupsToCopyError);
    expect(error).toMatchObject({ statusCode: 404, code: 'nothing_to_copy' });
  });

  it('refuses a week that does not start on the weekly reset', async () => {
    await expect(copy(day('2026-12-24'))).rejects.toBeInstanceOf(InvalidWeekStartError);
  });

  it('keeps the weekly lock in the copied week', async () => {
    const first = await newGroup();
    await newGroup();
    await addGroupMember(first.id, 'A', 'DPS');

    const [, copiedSecond] = await copy();
    await expect(addGroupMember(copiedSecond.id, 'A', 'DPS')).rejects.toBeInstanceOf(
      RaidGroupMemberAlreadyAssignedError,
    );
  });
});
