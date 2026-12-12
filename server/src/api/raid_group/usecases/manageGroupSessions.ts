import {
  RaidSessionNotFoundError,
  RaidSessionOutsideWeekError,
  RaidSessionOverlapError,
} from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import type { RaidGroupRecord, RaidGroupView, SessionInput } from '../raid_group.types';
import { intervalsOverlap, isInWeek, sessionInterval } from '../raid_group.week';
import { getGroupView, isUniqueViolation, loadEditableGroup } from './groupView';

/**
 * @throws {RaidSessionOutsideWeekError} si le jour sort de la semaine du groupe
 * @throws {RaidSessionOverlapError} si le créneau chevauche une autre session du groupe
 */
function assertSessionFits(group: RaidGroupRecord, input: SessionInput, ignoredId?: number) {
  if (!isInWeek(input.date, group.weekStart)) throw new RaidSessionOutsideWeekError();

  const interval = sessionInterval(group.weekStart, input);
  const overlaps = group.sessions
    .filter((session) => session.id !== ignoredId)
    .some((session) => intervalsOverlap(interval, sessionInterval(group.weekStart, session)));
  if (overlaps) throw new RaidSessionOverlapError();
}

/**
 * Ajoute une session (jour + créneau) au groupe : tous ses joueurs y
 * participent, sans nouvelle affectation.
 *
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidSessionOutsideWeekError}
 * @throws {RaidSessionOverlapError}
 */
export async function addGroupSession(
  groupId: number,
  input: SessionInput,
): Promise<RaidGroupView> {
  const group = await loadEditableGroup(groupId);
  assertSessionFits(group, input);

  try {
    await groupRepo.addSession(groupId, input);
  } catch (error) {
    if (isUniqueViolation(error)) throw new RaidSessionOverlapError();
    throw error;
  }
  return getGroupView(groupId);
}

/**
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidSessionNotFoundError} si la session n'est pas dans ce groupe
 * @throws {RaidSessionOutsideWeekError}
 * @throws {RaidSessionOverlapError}
 */
export async function updateGroupSession(
  groupId: number,
  sessionId: number,
  input: SessionInput,
): Promise<RaidGroupView> {
  const group = await loadEditableGroup(groupId);
  if (!group.sessions.some((session) => session.id === sessionId)) {
    throw new RaidSessionNotFoundError();
  }
  assertSessionFits(group, input, sessionId);

  try {
    const { count } = await groupRepo.updateSession(groupId, sessionId, input);
    if (count === 0) throw new RaidSessionNotFoundError();
  } catch (error) {
    if (isUniqueViolation(error)) throw new RaidSessionOverlapError();
    throw error;
  }
  return getGroupView(groupId);
}

/**
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidSessionNotFoundError} si la session n'est pas dans ce groupe
 */
export async function removeGroupSession(
  groupId: number,
  sessionId: number,
): Promise<RaidGroupView> {
  await loadEditableGroup(groupId);
  const { count } = await groupRepo.removeSession(groupId, sessionId);
  if (count === 0) throw new RaidSessionNotFoundError();

  return getGroupView(groupId);
}
