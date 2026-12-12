import type { raid_group_members, raid_group_sessions, raid_groups, raids } from '@prisma/client';

export type RaidGroupEntity = raid_groups;
export type RaidGroupMemberEntity = raid_group_members;
export type RaidGroupSessionEntity = raid_group_sessions;

export type RaidSummary = Pick<raids, 'id' | 'name' | 'maxPlayers' | 'image_button_small'>;

/** Groupe tel que le repository le charge, avec ses relations. */
export type RaidGroupRecord = RaidGroupEntity & {
  raid: RaidSummary;
  members: RaidGroupMemberEntity[];
  sessions: RaidGroupSessionEntity[];
};

export type RaidGroupRole = 'TANK' | 'HEALER' | 'DPS';

/** Groupe servi par l'API : jours au format "YYYY-MM-DD". */
export interface RaidGroupView {
  id: number;
  realmId: number;
  raidId: number;
  weekStart: string;
  weekEnd: string;
  /** Semaine terminée : lecture seule. */
  closed: boolean;
  name: string;
  note: string | null;
  raid: RaidSummary;
  members: Array<{ id: number; userId: string; role: string }>;
  sessions: Array<{ id: number; date: string; startTime: string; endTime: string }>;
}

export interface ListRaidGroupsFilters {
  realmId: number;
  weekStart: Date;
  raidId?: number;
}

export interface CreateRaidGroupInput {
  realmId: number;
  raidId: number;
  weekStart: Date;
  name?: string;
  note?: string | null;
  createdBy: string;
}

export interface UpdateRaidGroupInput {
  name?: string;
  note?: string | null;
}

export interface SessionInput {
  date: Date;
  startTime: string;
  endTime: string;
}
