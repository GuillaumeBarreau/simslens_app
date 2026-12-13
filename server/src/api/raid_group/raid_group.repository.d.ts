import type {
  ListRaidGroupsFilters,
  RaidGroupEntity,
  RaidGroupMemberEntity,
  RaidGroupRecord,
} from './raid_group.types';

type GroupScope = Pick<RaidGroupEntity, 'id' | 'realmId' | 'raidId' | 'weekStart'>;

/**
 * Contrat du repository, qui reste écrit en JavaScript.
 * Voir docs/api/architecture.md pour la raison d'être de ce fichier.
 */
declare const raidGroupRepository: {
  findAll(filters: ListRaidGroupsFilters): Promise<RaidGroupRecord[]>;
  findById(id: number): Promise<RaidGroupRecord | null>;
  belongsToRealm(id: number, realmId: number): Promise<boolean>;
  findRealmGameVersion(realmId: number): Promise<string | null>;
  findRaid(
    raidId: number,
  ): Promise<{ id: number; gameVersion: string; status: string; maxPlayers: number | null } | null>;
  findGroupNames(scope: { realmId: number; raidId: number; weekStart: Date }): Promise<string[]>;
  create(data: {
    realmId: number;
    raidId: number;
    weekStart: Date;
    name: string;
    note?: string | null;
    createdBy: string;
  }): Promise<RaidGroupRecord>;
  update(id: number, data: { name?: string; note?: string | null }): Promise<RaidGroupRecord>;
  remove(id: number): Promise<RaidGroupEntity>;
  findAssignment(scope: {
    realmId: number;
    raidId: number;
    weekStart: Date;
    userId: string;
  }): Promise<(RaidGroupMemberEntity & { group: { id: number; name: string } }) | null>;
  addMember(group: GroupScope, userId: string, role: string): Promise<RaidGroupMemberEntity>;
  /** Retire l'affectation actuelle du joueur puis l'affecte au groupe, en une transaction. */
  moveMember(group: GroupScope, userId: string, role: string): Promise<RaidGroupMemberEntity>;
  updateMemberRole(groupId: number, userId: string, role: string): Promise<{ count: number }>;
  removeMember(groupId: number, userId: string): Promise<{ count: number }>;
  findUpcomingEventIds(groupId: number, now: Date): Promise<number[]>;
  findEventGroup(eventId: number): Promise<{ id: number; name: string } | null>;
  findMemberRole(groupId: number, userId: string): Promise<string | null>;
  findMemberUserIds(groupId: number): Promise<string[] | null>;
  findSignedUpUserIds(eventId: number): Promise<string[]>;
  /** Compte → personnage par défaut (le plus ancien validé de la guilde). */
  findDefaultCharacters(realmId: number, userIds: string[]): Promise<Map<string, number>>;
  createSignups(
    signups: Array<{ eventId: number; characterId: number; status: 'PRESENT'; role: string }>,
  ): Promise<{ count: number }>;
  removeUserSignups(eventIds: number[], userId: string): Promise<{ count: number }>;
  updateUserSignupRole(
    eventIds: number[],
    userId: string,
    role: string,
  ): Promise<{ count: number }>;
  copyGroups(input: {
    realmId: number;
    raidId: number;
    weekStart: Date;
    createdBy: string;
    groups: Array<{
      name: string;
      note: string | null;
      members: Array<{ userId: string; role: string }>;
    }>;
  }): Promise<number[]>;
  findRealmUserIds(realmId: number, userIds: string[]): Promise<Set<string>>;
};

export default raidGroupRepository;
