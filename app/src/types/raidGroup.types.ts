import type { DateString, DungeonRole, ID, TimeString } from './common.types';

/** Rôle d'un joueur dans un groupe de raid, comme dans ses disponibilités. */
export type RaidGroupRole = DungeonRole;

export interface RaidGroupMember {
  id: ID;
  userId: string;
  role: RaidGroupRole;
}

/**
 * Réponse d'un joueur à une soirée du groupe (SIMS-104). Un membre y est inscrit
 * d'office ; un joueur hors groupe qui répond est un candidat.
 */
export interface RaidGroupResponse {
  userId: string;
  characterId: ID | null;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'TENTATIVE' | 'BENCH' | string;
  role: string | null;
  /** Heure d'arrivée annoncée, pour un retard. */
  lateTime: TimeString | null;
  isMember: boolean;
}

/** Soirée du calendrier réservée à un groupe, telle que l'API la sert. */
export interface RaidGroupEventDto {
  id: ID;
  title: string;
  /** Instants ISO. */
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
  /** Membres qui se sont déclarés absents. */
  absentUserIds: string[];
  /** Réponses à la soirée, membres et candidats. */
  responses?: RaidGroupResponse[];
}

/**
 * Soirée d'un groupe (SIMS-098) : un événement du calendrier réservé au
 * groupe, ramené au jour et au créneau locaux du navigateur. `id` est celui
 * de l'événement.
 */
export interface RaidGroupSession {
  id: ID;
  title: string;
  /** "YYYY-MM-DD" */
  date: DateString;
  startTime: TimeString;
  /** Antérieure au début : la soirée se termine après minuit. */
  endTime: TimeString;
  absentUserIds: string[];
  /** Réponses à la soirée, membres et candidats. */
  responses: RaidGroupResponse[];
}

/**
 * Groupe de raid hebdomadaire (SIMS-096) : les joueurs affectés à un raid
 * pour une semaine de reset, et les soirées qu'ils jouent ensemble.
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
  /** Soirées du calendrier réservées au groupe, hors soirées annulées. */
  sessions: RaidGroupSession[];
}

/** Groupe tel que l'API le sert : ses soirées sont des événements du calendrier. */
export type RaidGroupDto = Omit<RaidGroup, 'sessions'> & { events: RaidGroupEventDto[] };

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

export interface CopyPreviousRaidWeekPayload {
  realmId: ID;
  raidId: ID;
  /** Semaine à remplir avec les groupes de la précédente. */
  weekStart: DateString;
}
