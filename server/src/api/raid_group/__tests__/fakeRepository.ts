import type { RaidGroupMemberEntity, RaidGroupRecord } from '../raid_group.types';

/**
 * Repository en mémoire, avec les mêmes contraintes d'unicité que la base
 * (migration add_raid_groups) : les cas d'usage y sont joués de bout en bout.
 * Il porte aussi les soirées du calendrier, leurs inscriptions et les
 * personnages, pour les soirées réservées à un groupe (SIMS-098).
 */

type Raid = { id: number; gameVersion: string; status: string; maxPlayers: number | null };
type EventStatus = 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
type FakeEvent = {
  id: number;
  realmId: number;
  raidGroupId: number | null;
  title: string;
  startTime: Date;
  endTime: Date;
  status: EventStatus;
};
type FakeCharacter = { id: number; userId: string | null; realmId: number };
type FakeSignup = {
  eventId: number;
  characterId: number;
  status: string;
  role: string | null;
  lateTime?: string | null;
};

export function uniqueViolation(): Error {
  return Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
}

export function createFakeRepository() {
  let nextId = 1;
  const realms = new Map<number, string>();
  const raids = new Map<number, Raid>();
  const groups = new Map<number, Omit<RaidGroupRecord, 'raid' | 'members' | 'events'>>();
  let members: RaidGroupMemberEntity[] = [];
  const events: FakeEvent[] = [];
  const characters: FakeCharacter[] = [];
  let signups: FakeSignup[] = [];

  const userOf = (characterId: number) =>
    characters.find((c) => c.id === characterId)?.userId ?? null;

  const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

  function record(id: number): RaidGroupRecord | null {
    const group = groups.get(id);
    if (!group) return null;
    const raid = raids.get(group.raidId) as Raid;
    return {
      ...group,
      raid: {
        id: raid.id,
        name: `Raid ${raid.id}`,
        maxPlayers: raid.maxPlayers,
        image_button_small: null,
      },
      members: members.filter((m) => m.groupId === id),
      events: events
        .filter((e) => e.raidGroupId === id)
        .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
        .map(({ id: eventId, title, startTime, endTime, status }) => ({
          id: eventId,
          title,
          startTime,
          endTime,
          status,
          signups: signups
            .filter((s) => s.eventId === eventId)
            .map((s) => ({
              status: s.status,
              role: s.role,
              lateTime: s.lateTime ?? null,
              characterId: s.characterId,
              character: { userId: userOf(s.characterId) },
            })),
        })),
    };
  }

  type Scope = { id: number; realmId: number; raidId: number; weekStart: Date };

  function insertMember(group: Scope, userId: string, role: string): RaidGroupMemberEntity {
    const locked = members.some(
      (m) =>
        m.realmId === group.realmId &&
        m.raidId === group.raidId &&
        sameDay(m.weekStart, group.weekStart) &&
        m.userId === userId,
    );
    if (locked) throw uniqueViolation();
    const member = {
      id: nextId++,
      groupId: group.id,
      realmId: group.realmId,
      raidId: group.raidId,
      weekStart: group.weekStart,
      userId,
      role,
      createdAt: new Date(),
    };
    members.push(member);
    return member;
  }

  const repository = {
    async findAll({
      realmId,
      weekStart,
      raidId,
    }: {
      realmId: number;
      weekStart: Date;
      raidId?: number;
    }) {
      return [...groups.values()]
        .filter(
          (g) =>
            g.realmId === realmId &&
            sameDay(g.weekStart, weekStart) &&
            (!raidId || g.raidId === raidId),
        )
        .map((g) => record(g.id) as RaidGroupRecord);
    },
    async findById(id: number) {
      return record(id);
    },
    async belongsToRealm(id: number, realmId: number) {
      return groups.get(id)?.realmId === realmId;
    },
    async findRealmGameVersion(realmId: number) {
      return realms.get(realmId) ?? null;
    },
    async findRaid(raidId: number) {
      return raids.get(raidId) ?? null;
    },
    async findGroupNames(scope: { realmId: number; raidId: number; weekStart: Date }) {
      return [...groups.values()]
        .filter(
          (g) =>
            g.realmId === scope.realmId &&
            g.raidId === scope.raidId &&
            sameDay(g.weekStart, scope.weekStart),
        )
        .map((g) => g.name);
    },
    async create(data: {
      realmId: number;
      raidId: number;
      weekStart: Date;
      name: string;
      note?: string | null;
      createdBy: string;
    }) {
      const names = await repository.findGroupNames(data);
      if (names.includes(data.name)) throw uniqueViolation();
      const id = nextId++;
      groups.set(id, {
        id,
        realmId: data.realmId,
        raidId: data.raidId,
        weekStart: data.weekStart,
        name: data.name,
        note: data.note ?? null,
        createdBy: data.createdBy,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return record(id) as RaidGroupRecord;
    },
    async update(id: number, data: { name?: string; note?: string | null }) {
      const group = groups.get(id);
      if (!group) throw new Error('Record not found');
      groups.set(id, { ...group, ...data });
      return record(id) as RaidGroupRecord;
    },
    async remove(id: number) {
      const group = groups.get(id);
      groups.delete(id);
      members = members.filter((m) => m.groupId !== id);
      // Clé étrangère SET NULL : les soirées restent, sans lien.
      events.forEach((e) => {
        if (e.raidGroupId === id) e.raidGroupId = null;
      });
      return group;
    },
    async findAssignment(scope: {
      realmId: number;
      raidId: number;
      weekStart: Date;
      userId: string;
    }) {
      const member = members.find(
        (m) =>
          m.realmId === scope.realmId &&
          m.raidId === scope.raidId &&
          sameDay(m.weekStart, scope.weekStart) &&
          m.userId === scope.userId,
      );
      if (!member) return null;
      const group = groups.get(member.groupId);
      return { ...member, group: { id: member.groupId, name: group?.name ?? '' } };
    },
    async addMember(group: Scope, userId: string, role: string) {
      return insertMember(group, userId, role);
    },
    async moveMember(group: Scope, userId: string, role: string) {
      members = members.filter(
        (m) =>
          !(
            m.realmId === group.realmId &&
            m.raidId === group.raidId &&
            sameDay(m.weekStart, group.weekStart) &&
            m.userId === userId
          ),
      );
      return insertMember(group, userId, role);
    },
    async updateMemberRole(groupId: number, userId: string, role: string) {
      const targets = members.filter((m) => m.groupId === groupId && m.userId === userId);
      targets.forEach((m) => {
        m.role = role;
      });
      return { count: targets.length };
    },
    async removeMember(groupId: number, userId: string) {
      const before = members.length;
      members = members.filter((m) => !(m.groupId === groupId && m.userId === userId));
      return { count: before - members.length };
    },
    async findUpcomingEventIds(groupId: number, now: Date) {
      return events
        .filter(
          (e) =>
            e.raidGroupId === groupId &&
            e.status === 'SCHEDULED' &&
            e.startTime.getTime() > now.getTime(),
        )
        .map((e) => e.id);
    },
    async findEventGroup(eventId: number) {
      const event = events.find((e) => e.id === eventId);
      const group = event?.raidGroupId ? groups.get(event.raidGroupId) : null;
      return group ? { id: group.id, name: group.name } : null;
    },
    async findMemberRole(groupId: number, userId: string) {
      return members.find((m) => m.groupId === groupId && m.userId === userId)?.role ?? null;
    },
    async findSignedUpUserIds(eventId: number) {
      return signups
        .filter((s) => s.eventId === eventId)
        .map((s) => userOf(s.characterId))
        .filter((userId): userId is string => !!userId);
    },
    async findDefaultCharacters(realmId: number, userIds: string[]) {
      const byUser = new Map<string, number>();
      for (const character of characters) {
        if (
          character.userId &&
          character.realmId === realmId &&
          userIds.includes(character.userId) &&
          !byUser.has(character.userId)
        ) {
          byUser.set(character.userId, character.id);
        }
      }
      return byUser;
    },
    async createSignups(rows: FakeSignup[]) {
      let count = 0;
      for (const row of rows) {
        const exists = signups.some(
          (s) => s.eventId === row.eventId && s.characterId === row.characterId,
        );
        if (!exists) {
          signups.push({ ...row });
          count += 1;
        }
      }
      return { count };
    },
    async removeUserSignups(eventIds: number[], userId: string) {
      const before = signups.length;
      signups = signups.filter(
        (s) => !(eventIds.includes(s.eventId) && userOf(s.characterId) === userId),
      );
      return { count: before - signups.length };
    },
    async updateUserSignupRole(eventIds: number[], userId: string, role: string) {
      const targets = signups.filter(
        (s) => eventIds.includes(s.eventId) && userOf(s.characterId) === userId,
      );
      targets.forEach((s) => {
        s.role = role;
      });
      return { count: targets.length };
    },
    async copyGroups(input: {
      realmId: number;
      raidId: number;
      weekStart: Date;
      createdBy: string;
      groups: Array<{
        name: string;
        note: string | null;
        members: Array<{ userId: string; role: string }>;
      }>;
    }) {
      const created: number[] = [];
      for (const source of input.groups) {
        const group = await repository.create({ ...input, name: source.name, note: source.note });
        source.members.forEach((m) => insertMember(group, m.userId, m.role));
        created.push(group.id);
      }
      return created;
    },
    async findRealmUserIds(realmId: number, userIds: string[]) {
      return new Set(
        characters
          .filter((c) => c.realmId === realmId && c.userId && userIds.includes(c.userId))
          .map((c) => c.userId as string),
      );
    },
  };

  return {
    repository,
    seedRealm(id: number, gameVersion: string) {
      realms.set(id, gameVersion);
    },
    seedRaid(raid: Raid) {
      raids.set(raid.id, raid);
    },
    /** Personnage validé du compte dans la guilde ; renvoie son id. */
    seedCharacter(userId: string | null, realmId: number) {
      const id = nextId++;
      characters.push({ id, userId, realmId });
      return id;
    },
    seedEvent(event: {
      realmId: number;
      raidGroupId?: number | null;
      startTime: Date;
      status?: EventStatus;
    }) {
      const id = nextId++;
      events.push({
        id,
        realmId: event.realmId,
        raidGroupId: event.raidGroupId ?? null,
        title: `Soirée ${id}`,
        startTime: event.startTime,
        endTime: new Date(event.startTime.getTime() + 3 * 60 * 60 * 1000),
        status: event.status ?? 'SCHEDULED',
      });
      return id;
    },
    seedSignup(
      eventId: number,
      characterId: number,
      status: string,
      role: string | null = null,
      lateTime: string | null = null,
    ) {
      signups.push({ eventId, characterId, status, role, lateTime });
    },
    /** Inscriptions d'une soirée, par compte. */
    signupsOf(eventId: number) {
      return signups
        .filter((s) => s.eventId === eventId)
        .map((s) => ({ userId: userOf(s.characterId), status: s.status, role: s.role }))
        .sort((a, b) => String(a.userId).localeCompare(String(b.userId)));
    },
    eventGroupId: (eventId: number) => events.find((e) => e.id === eventId)?.raidGroupId ?? null,
    memberCount: () => members.length,
  };
}
