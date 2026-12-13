/**
 * Logique des groupes de raid hebdomadaires (SIMS-096), sans React : semaine
 * de reset, joueurs de la guilde, disponibilités et affectations.
 */
import dayjs, { type Dayjs } from 'dayjs';
import type { Character } from 'types/character.types';
import type { DungeonAvailability } from 'types/dungeon.types';
import type {
  RaidGroup,
  RaidGroupMember,
  RaidGroupRole,
  RaidGroupSession,
} from 'types/raidGroup.types';

/** Jour du reset hebdomadaire : mercredi (0 = dimanche). Miroir du serveur. */
export const RAID_WEEK_START_DAY = 3;

const DAY_FORMAT = 'YYYY-MM-DD';

/** Jour du reset de la semaine de raid qui contient `date`, "YYYY-MM-DD". */
export function raidWeekStart(date: Dayjs | Date | string): string {
  const day = dayjs(date).startOf('day');
  const daysBack = (day.day() - RAID_WEEK_START_DAY + 7) % 7;
  return day.subtract(daysBack, 'day').format(DAY_FORMAT);
}

export function shiftWeek(weekStart: string, weeks: number): string {
  return dayjs(weekStart)
    .add(weeks * 7, 'day')
    .format(DAY_FORMAT);
}

/** Les sept jours de la semaine, du reset à la veille du suivant. */
export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) =>
    dayjs(weekStart).add(index, 'day').format(DAY_FORMAT),
  );
}

/** Une semaine est passée quand son dernier jour est derrière nous. */
export function isPastWeek(weekStart: string, today: Dayjs | Date | string = dayjs()): boolean {
  return dayjs(weekStart).add(6, 'day').isBefore(dayjs(today), 'day');
}

export interface RaidPlayer {
  userId: string;
  /** Nom du premier personnage du joueur dans la guilde. */
  name: string;
  class: string | null;
  role: RaidGroupRole;
  /** Tous ses personnages, pour la recherche. */
  characterNames: string[];
}

function characterRole(character: Character): RaidGroupRole {
  const own = character.role?.toUpperCase();
  if (own === 'TANK' || own === 'HEALER' || own === 'DPS') return own;
  const specRole = character.specialization?.role?.toUpperCase();
  if (specRole === 'TANK' || specRole === 'HEALER') return specRole;
  return 'DPS';
}

/**
 * Joueurs affectables : un par compte, à partir des personnages de la guilde.
 * Un personnage sans compte lié ne peut pas recevoir d'affectation.
 */
export function buildPlayers(characters: Character[]): RaidPlayer[] {
  const players = new Map<string, RaidPlayer>();
  for (const character of characters) {
    if (!character.userId || character.archived) continue;
    const userId = String(character.userId);
    const known = players.get(userId);
    if (known) {
      known.characterNames.push(character.name);
    } else {
      players.set(userId, {
        userId,
        name: character.name,
        class: character.class ?? null,
        role: characterRole(character),
        characterNames: [character.name],
      });
    }
  }
  return [...players.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export interface AvailabilitySlot {
  /** "YYYY-MM-DD", jour local du créneau. */
  date: string;
  startTime: string;
  endTime: string;
  roles: RaidGroupRole[];
}

function parseRoles(raw: string): RaidGroupRole[] {
  try {
    const roles: unknown = JSON.parse(raw);
    return Array.isArray(roles)
      ? roles.filter((role): role is RaidGroupRole => ['TANK', 'HEALER', 'DPS'].includes(role))
      : [];
  } catch {
    return [];
  }
}

/**
 * Créneaux de type RAID de la semaine, par joueur. Les disponibilités de
 * donjon (M0, M+) ne valent pas pour un raid.
 */
export function raidSlotsByUser(
  availabilities: DungeonAvailability[],
  weekStart: string,
): Map<string, AvailabilitySlot[]> {
  const days = new Set(weekDays(weekStart));
  const byUser = new Map<string, AvailabilitySlot[]>();
  for (const availability of availabilities) {
    if (availability.type !== 'RAID') continue;
    const date = dayjs(availability.date).format(DAY_FORMAT);
    if (!days.has(date)) continue;
    const userId = String(availability.userId);
    const slots = byUser.get(userId) ?? [];
    slots.push({
      date,
      startTime: availability.startTime,
      endTime: availability.endTime,
      roles: parseRoles(availability.roles),
    });
    byUser.set(userId, slots);
  }
  for (const slots of byUser.values()) {
    slots.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }
  return byUser;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Intervalle en minutes ; une fin antérieure au début passe minuit. */
function interval(startTime: string, endTime: string): [number, number] {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return [start, end > start ? end : end + 1440];
}

/** Le joueur a-t-il un créneau qui couvre toute la session ? */
export function coversSession(slots: AvailabilitySlot[], session: RaidGroupSession): boolean {
  const [sessionStart, sessionEnd] = interval(session.startTime, session.endTime);
  return slots.some((slot) => {
    if (slot.date !== session.date) return false;
    const [slotStart, slotEnd] = interval(slot.startTime, slot.endTime);
    return slotStart <= sessionStart && slotEnd >= sessionEnd;
  });
}

/** Sessions du groupe que les disponibilités du joueur ne couvrent pas. */
export function uncoveredSessions(
  slots: AvailabilitySlot[] | undefined,
  sessions: RaidGroupSession[],
): RaidGroupSession[] {
  return sessions.filter((session) => !coversSession(slots ?? [], session));
}

/** Intervalle absolu de la soirée, en minutes : comparable d'un jour à l'autre. */
function sessionRange(session: RaidGroupSession): [number, number] {
  const day = dayjs(session.date).diff('2000-01-01', 'day') * 1440;
  const [start, end] = interval(session.startTime, session.endTime);
  return [day + start, day + end];
}

/** Soirée du groupe qui chevauche celle d'un autre groupe du joueur. */
export interface SessionConflict {
  session: RaidGroupSession;
  otherGroup: RaidGroup;
  otherSession: RaidGroupSession;
}

/**
 * Joueurs du groupe attendus à deux endroits à la fois : une soirée du groupe
 * chevauche celle d'un autre groupe (d'un autre raid, par exemple) dont ils
 * sont aussi membres. Une absence déclarée sur l'une des deux lève le conflit.
 */
export function sessionConflictsByUser(
  group: RaidGroup,
  weekGroups: RaidGroup[],
): Map<string, SessionConflict[]> {
  const conflicts = new Map<string, SessionConflict[]>();
  const memberIds = new Set(group.members.map((member) => member.userId));
  for (const otherGroup of weekGroups) {
    if (otherGroup.id === group.id) continue;
    const shared = otherGroup.members.filter((member) => memberIds.has(member.userId));
    if (shared.length === 0) continue;
    for (const session of group.sessions) {
      const [start, end] = sessionRange(session);
      for (const otherSession of otherGroup.sessions) {
        const [otherStart, otherEnd] = sessionRange(otherSession);
        if (start >= otherEnd || otherStart >= end) continue;
        for (const { userId } of shared) {
          if (session.absentUserIds.includes(userId)) continue;
          if (otherSession.absentUserIds.includes(userId)) continue;
          conflicts.set(userId, [
            ...(conflicts.get(userId) ?? []),
            { session, otherGroup, otherSession },
          ]);
        }
      }
    }
  }
  return conflicts;
}

/**
 * Affectation de chaque joueur pour un raid : son groupe de la semaine. Au
 * plus un par joueur, c'est la règle de l'ID de raid.
 */
export function assignmentsByUser(groups: RaidGroup[], raidId: number): Map<string, RaidGroup> {
  const assignments = new Map<string, RaidGroup>();
  for (const group of groups) {
    if (group.raidId !== raidId) continue;
    for (const member of group.members) assignments.set(member.userId, group);
  }
  return assignments;
}

export type CandidateStatus = 'free' | 'in_group' | 'elsewhere';

export interface Candidate {
  player: RaidPlayer;
  status: CandidateStatus;
  /** Groupe du même raid où le joueur est déjà affecté cette semaine. */
  assignedTo: RaidGroup | null;
  slots: AvailabilitySlot[];
  /** Sessions du groupe cible qu'il ne peut pas jouer. */
  missedSessions: RaidGroupSession[];
  /** Disponible sur toutes les sessions du groupe (ou a déclaré un créneau s'il n'y en a aucune). */
  available: boolean;
}

/**
 * Joueurs proposés pour un groupe : d'abord les disponibles, puis les autres ;
 * les joueurs déjà affectés à un autre groupe du raid restent visibles, à part.
 */
export function buildCandidates(
  target: RaidGroup,
  groups: RaidGroup[],
  players: RaidPlayer[],
  slotsByUser: Map<string, AvailabilitySlot[]>,
): Candidate[] {
  const assignments = assignmentsByUser(groups, target.raidId);
  const rank = (candidate: Candidate) =>
    (candidate.status === 'free' ? 0 : candidate.status === 'elsewhere' ? 2 : 4) +
    (candidate.available ? 0 : 1);

  return players
    .map((player): Candidate => {
      const assignedTo = assignments.get(player.userId) ?? null;
      const slots = slotsByUser.get(player.userId) ?? [];
      const missedSessions = uncoveredSessions(slots, target.sessions);
      return {
        player,
        status: !assignedTo ? 'free' : assignedTo.id === target.id ? 'in_group' : 'elsewhere',
        assignedTo,
        slots,
        missedSessions,
        available: target.sessions.length > 0 ? missedSessions.length === 0 : slots.length > 0,
      };
    })
    .sort((a, b) => rank(a) - rank(b) || a.player.name.localeCompare(b.player.name));
}

/** État d'un membre du groupe pour une soirée donnée. */
export type MemberNightState = 'present' | 'late' | 'absent' | 'conflict' | 'unanswered';

export interface NightMember {
  member: RaidGroupMember;
  state: MemberNightState;
  /** Heure d'arrivée annoncée, pour un retard. */
  lateTime: string | null;
  /** Soirée d'un autre groupe du joueur qui chevauche celle-ci. */
  conflict: SessionConflict | null;
  /** Un créneau déclaré par le joueur couvre la soirée. */
  hasSlot: boolean;
}

/**
 * D'où vient la disponibilité d'un candidat : il a répondu à la soirée, ou un
 * créneau qu'il a déclaré la couvre.
 */
export type CandidateSource = 'signup' | 'slot';

/** Joueur hors groupe disponible pour une soirée : l'officier l'affecte ou non. */
export interface NightCandidate {
  userId: string;
  /** Absent si le compte n'a plus de personnage dans la guilde. */
  player: RaidPlayer | undefined;
  source: CandidateSource;
  /** Heure d'arrivée, s'il a répondu « en retard ». */
  lateTime: string | null;
  /** Rôle proposé : celui qu'il a annoncé, sinon celui de son créneau ou de son personnage. */
  role: RaidGroupRole;
  /** Groupe du même raid où il est déjà affecté cette semaine. */
  assignedTo: RaidGroup | null;
}

export interface NightRoster {
  members: NightMember[];
  candidates: NightCandidate[];
  /** Membres attendus ce soir-là : présents ou en retard. */
  ready: number;
}

function asRole(value: string | null | undefined): RaidGroupRole | null {
  return value === 'TANK' || value === 'HEALER' || value === 'DPS' ? value : null;
}

/**
 * Qui est là pour une soirée du groupe (SIMS-105).
 *
 * Membres : leur réponse à la soirée fait foi — absent, en retard, présent — et
 * un chevauchement avec la soirée d'un autre de leurs groupes est signalé.
 *
 * Candidats : les joueurs hors groupe disponibles ce soir-là, soit parce qu'ils
 * ont répondu « présent » ou « en retard » à la soirée, soit parce qu'un créneau
 * déclaré la couvre. Une réponse « absent » l'emporte sur un créneau.
 */
export function buildNightRoster(
  group: RaidGroup,
  session: RaidGroupSession,
  weekGroups: RaidGroup[],
  players: RaidPlayer[],
  slotsByUser: Map<string, AvailabilitySlot[]>,
): NightRoster {
  const responses = new Map(session.responses.map((response) => [response.userId, response]));
  const conflicts = sessionConflictsByUser(group, weekGroups);
  const memberIds = new Set(group.members.map((member) => member.userId));

  const members = group.members.map((member): NightMember => {
    const response = responses.get(member.userId);
    const conflict =
      conflicts.get(member.userId)?.find((entry) => entry.session.id === session.id) ?? null;
    const absent = response?.status === 'ABSENT' || session.absentUserIds.includes(member.userId);
    const state: MemberNightState = absent
      ? 'absent'
      : conflict
        ? 'conflict'
        : response?.status === 'LATE'
          ? 'late'
          : response
            ? 'present'
            : 'unanswered';
    return {
      member,
      state,
      lateTime: state === 'late' ? (response?.lateTime ?? null) : null,
      conflict: state === 'conflict' ? conflict : null,
      hasSlot: coversSession(slotsByUser.get(member.userId) ?? [], session),
    };
  });

  const assignments = assignmentsByUser(weekGroups, group.raidId);
  const playersById = new Map(players.map((player) => [player.userId, player]));
  const candidates: NightCandidate[] = [];
  const seen = new Set<string>();

  for (const response of session.responses) {
    if (memberIds.has(response.userId) || seen.has(response.userId)) continue;
    seen.add(response.userId);
    if (response.status !== 'PRESENT' && response.status !== 'LATE') continue;
    const player = playersById.get(response.userId);
    candidates.push({
      userId: response.userId,
      player,
      source: 'signup',
      lateTime: response.status === 'LATE' ? response.lateTime : null,
      role: asRole(response.role) ?? player?.role ?? 'DPS',
      assignedTo: assignments.get(response.userId) ?? null,
    });
  }

  for (const player of players) {
    // Déjà vu : membre, ou joueur qui a répondu — y compris « absent ».
    if (memberIds.has(player.userId) || seen.has(player.userId)) continue;
    const slot = (slotsByUser.get(player.userId) ?? []).find((candidate) =>
      coversSession([candidate], session),
    );
    if (!slot) continue;
    candidates.push({
      userId: player.userId,
      player,
      source: 'slot',
      lateTime: null,
      role:
        slot.roles.length === 0 || slot.roles.includes(player.role) ? player.role : slot.roles[0],
      assignedTo: assignments.get(player.userId) ?? null,
    });
  }

  const rank = (candidate: NightCandidate) =>
    (candidate.assignedTo ? 2 : 0) + (candidate.source === 'signup' ? 0 : 1);
  candidates.sort(
    (a, b) => rank(a) - rank(b) || (a.player?.name ?? '').localeCompare(b.player?.name ?? ''),
  );

  return {
    members,
    candidates,
    ready: members.filter(({ state }) => state === 'present' || state === 'late').length,
  };
}

/** Nombre de joueurs qui ont déclaré un créneau de raid ce jour-là. */
export function availableCountOn(
  day: string,
  slotsByUser: Map<string, AvailabilitySlot[]>,
): number {
  let count = 0;
  for (const slots of slotsByUser.values()) {
    if (slots.some((slot) => slot.date === day)) count += 1;
  }
  return count;
}

/** Soirée affichée d'office : la prochaine à venir, sinon la dernière jouée. */
export function defaultSession(
  sessions: RaidGroupSession[],
  today: Dayjs | Date | string = dayjs(),
): RaidGroupSession | null {
  if (sessions.length === 0) return null;
  const from = dayjs(today).format(DAY_FORMAT);
  return sessions.find((session) => session.date >= from) ?? sessions[sessions.length - 1];
}

/** Rôle proposé : celui du personnage s'il le déclare disponible, sinon son premier rôle déclaré. */
export function suggestRole(candidate: Candidate): RaidGroupRole {
  const declared = new Set(candidate.slots.flatMap((slot) => slot.roles));
  if (declared.size === 0 || declared.has(candidate.player.role)) return candidate.player.role;
  return [...declared][0];
}

/** Premier nom « Groupe N » libre, pour pré-remplir la création. */
export function nextGroupName(groups: RaidGroup[], raidId: number, label: string): string {
  const taken = new Set(
    groups.filter((group) => group.raidId === raidId).map((group) => group.name.toLowerCase()),
  );
  let index = 1;
  while (taken.has(`${label} ${index}`.toLowerCase())) index += 1;
  return `${label} ${index}`;
}

export interface ApiErrorInfo {
  code: string | null;
  message: string;
  /** Groupe où le joueur est déjà affecté, pour un refus `already_assigned`. */
  assignedGroupName: string | null;
}

type ApiErrorBody = {
  error?: string;
  message?: string;
  errors?: Array<{ groupName?: string }>;
};

/**
 * `apiClient` rejette le corps de la réponse d'erreur lui-même
 * (`{ error, message, errors }`) ; une erreur axios brute le porte dans
 * `response.data`. Les deux formes sont lues.
 */
export function readApiError(error: unknown): ApiErrorInfo {
  const raw = (error ?? {}) as ApiErrorBody & { response?: { data?: ApiErrorBody } };
  const body = raw.response?.data ?? raw;
  return {
    code: typeof body.error === 'string' ? body.error : null,
    message: body.message || raw.message || String(error),
    assignedGroupName: body.errors?.[0]?.groupName ?? null,
  };
}
