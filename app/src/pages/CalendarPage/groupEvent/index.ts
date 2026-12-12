/**
 * Soirée planifiée depuis un groupe de raid (SIMS-100) : le formulaire du
 * calendrier s'ouvre déjà réglé sur le raid, le groupe et un jour de sa semaine.
 */
import dayjs, { type Dayjs } from 'dayjs';
import type { RaidWithDifficulties } from 'types/raid';
import type { RaidGroup } from 'types/raidGroup.types';

import { weekDays } from '../../RaidGroupsPage/raidGroups';

/** Jours de la semaine du groupe encore à venir (tous, si la semaine est passée). */
export function groupEventDays(group: RaidGroup, today: Dayjs | Date | string = dayjs()): string[] {
  const days = weekDays(group.weekStart);
  const from = dayjs(today).format('YYYY-MM-DD');
  const upcoming = days.filter((day) => day >= from);
  return upcoming.length > 0 ? upcoming : days;
}

/** Premier jour à venir de la semaine du groupe qui n'a pas encore de soirée. */
export function defaultGroupEventDay(
  group: RaidGroup,
  today: Dayjs | Date | string = dayjs(),
): string {
  const days = groupEventDays(group, today);
  const planned = new Set(group.sessions.map((session) => session.date));
  return days.find((day) => !planned.has(day)) ?? days[0];
}

/** Difficulté proposée d'office pour le raid du groupe : la première connue. */
export function defaultGroupDifficultyId(group: RaidGroup, raids: RaidWithDifficulties[]): string {
  const raid = raids.find((candidate) => candidate.id === group.raidId);
  const difficulty = raid?.raid_difficulties?.[0];
  return difficulty ? String(difficulty.id) : '';
}
