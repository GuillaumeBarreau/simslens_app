import type {
  RaidGroupMemberEntity,
  RaidGroupRecord,
  RaidGroupSessionEntity,
} from '../raid_group.types';

/**
 * Repository en mémoire, avec les mêmes contraintes d'unicité que la base
 * (migration add_raid_groups) : les cas d'usage y sont joués de bout en bout.
 */

type Raid = { id: number; gameVersion: string; status: string; maxPlayers: number | null };

export function uniqueViolation(): Error {
  return Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
}

export function createFakeRepository() {
  let nextId = 1;
  const realms = new Map<number, string>();
  const raids = new Map<number, Raid>();
  const groups = new Map<number, Omit<RaidGroupRecord, 'raid' | 'members' | 'sessions'>>();
  let members: RaidGroupMemberEntity[] = [];
  let sessions: RaidGroupSessionEntity[] = [];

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
      sessions: sessions
        .filter((s) => s.groupId === id)
        .sort(
          (a, b) => a.date.getTime() - b.date.getTime() || a.startTime.localeCompare(b.startTime),
        ),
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
      sessions = sessions.filter((s) => s.groupId !== id);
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
    async addSession(groupId: number, data: { date: Date; startTime: string; endTime: string }) {
      const duplicate = sessions.some(
        (s) =>
          s.groupId === groupId && sameDay(s.date, data.date) && s.startTime === data.startTime,
      );
      if (duplicate) throw uniqueViolation();
      const session = { id: nextId++, groupId, ...data, createdAt: new Date() };
      sessions.push(session);
      return session;
    },
    async updateSession(
      groupId: number,
      sessionId: number,
      data: { date: Date; startTime: string; endTime: string },
    ) {
      const session = sessions.find((s) => s.id === sessionId && s.groupId === groupId);
      if (!session) return { count: 0 };
      Object.assign(session, data);
      return { count: 1 };
    },
    async removeSession(groupId: number, sessionId: number) {
      const before = sessions.length;
      sessions = sessions.filter((s) => !(s.id === sessionId && s.groupId === groupId));
      return { count: before - sessions.length };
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
    memberCount: () => members.length,
    sessionCount: () => sessions.length,
  };
}
