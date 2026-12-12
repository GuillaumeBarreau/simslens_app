import type { DateString, DungeonRole, ID, TimeString } from './common.types';

/** Rôle d'un joueur dans un groupe de raid, comme dans ses disponibilités. */
export type RaidGroupRole = DungeonRole;

export interface RaidGroupMember {
  id: ID;
  userId: string;
  role: RaidGroupRole;
}

/** Session d'un groupe : un jour de sa semaine et un créneau. */
export interface RaidGroupSession {
  id: ID;
  /** "YYYY-MM-DD" */
  date: DateString;
  startTime: TimeString;
  /** Antérieure au début : la session se termine après minuit. */
  endTime: TimeString;
}

/**
 * Groupe de raid hebdomadaire (SIMS-096) : les joueurs affectés à un raid
 * pour une semaine de reset, et les sessions qu'ils jouent ensemble.
 */
export interface RaidGroup {
  id: ID;
  realmId: ID;
  raidId: ID;
  /** Jour du reset, "YYYY-MM-DD". */
  weekStart: DateString;
  weekEnd: DateString;
  /** Semaine terminée : le groupe est une archive, en lecture seule. */
  closed: boolean;
  name: string;
  note: string | null;
  raid: { id: ID; name: string; maxPlayers: number | null; image_button_small: string | null };
  members: RaidGroupMember[];
  sessions: RaidGroupSession[];
}

export interface CreateRaidGroupPayload {
  realmId: ID;
  raidId: ID;
  weekStart: DateString;
  name?: string;
  note?: string;
}

export interface UpdateRaidGroupPayload {
  name?: string;
  note?: string | null;
}

export interface AddRaidGroupMemberPayload {
  userId: string;
  role: RaidGroupRole;
  /** Déplacement explicite depuis un autre groupe du même raid, la même semaine. */
  move?: boolean;
}

export interface RaidGroupSessionPayload {
  date: DateString;
  startTime: TimeString;
  endTime: TimeString;
}
