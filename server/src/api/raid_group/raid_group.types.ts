import type { EventStatus, raid_group_members, raid_groups, raids } from '@prisma/client';

export type RaidGroupEntity = raid_groups;
export type RaidGroupMemberEntity = raid_group_members;

/** Soirée du calendrier réservée au groupe, telle que le repository la charge. */
export interface RaidGroupEventRecord {
  id: number;
  title: string;
  startTime: Date;
  endTime: Date;
  status: EventStatus;
  signups: Array<{ status: string; character: { userId: string | null } }>;
}

export type RaidSummary = Pick<raids, 'id' | 'name' | 'maxPlayers' | 'image_button_small'>;

/** Groupe tel que le repository le charge, avec ses relations. */
export type RaidGroupRecord = RaidGroupEntity & {
  raid: RaidSummary;
  members: RaidGroupMemberEntity[];
  events: RaidGroupEventRecord[];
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
  /** Soirées du calendrier réservées au groupe (instants ISO). */
  events: Array<{
    id: number;
    title: string;
    startTime: string;
    endTime: string;
    status: EventStatus;
    /** Membres qui se sont déclarés absents à cette soirée. */
    absentUserIds: string[];
  }>;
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

export interface CopyPreviousWeekInput {
  realmId: number;
  raidId: number;
  /** Semaine à remplir ; la source est la semaine précédente. */
  weekStart: Date;
  createdBy: string;
}
