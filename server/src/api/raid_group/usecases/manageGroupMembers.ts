import realmRepo from '../../realm/realm.repository';
import {
  RaidGroupFullError,
  RaidGroupMemberAlreadyAssignedError,
  RaidGroupMemberAlreadyInGroupError,
  RaidGroupMemberNotFoundError,
  RaidGroupMemberNotInRealmError,
} from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import type { RaidGroupView } from '../raid_group.types';
import {
  enrollMemberInUpcomingEvents,
  updateMemberRoleInUpcomingEvents,
  withdrawMemberFromUpcomingEvents,
} from './groupEvents';
import { getGroupView, isUniqueViolation, loadEditableGroup } from './groupView';

interface AddMemberOptions {
  /** Déplacement explicite depuis un autre groupe du même raid, la même semaine. */
  move?: boolean;
}

/**
 * Affecte un joueur au groupe.
 *
 * Règle de l'ID de raid : un joueur n'a qu'un groupe par raid et par semaine.
 * S'il en a déjà un autre, l'affectation est refusée, sauf déplacement
 * explicite (`move`) qui retire d'abord l'ancienne. L'index unique de
 * `raid_group_members` garantit la règle même pour deux requêtes simultanées.
 *
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidGroupMemberNotInRealmError} si le joueur n'a aucun rôle sur le royaume
 * @throws {RaidGroupMemberAlreadyInGroupError} s'il est déjà dans ce groupe
 * @throws {RaidGroupMemberAlreadyAssignedError} s'il est dans un autre groupe, sans `move`
 * @throws {RaidGroupFullError} si le groupe a atteint la taille du raid
 */
export async function addGroupMember(
  groupId: number,
  userId: string,
  role: string,
  { move = false }: AddMemberOptions = {},
): Promise<RaidGroupView> {
  const group = await loadEditableGroup(groupId);

  const realmRole = await realmRepo.getRealmUserRole(group.realmId, userId);
  if (!realmRole) throw new RaidGroupMemberNotInRealmError();

  const current = await groupRepo.findAssignment({
    realmId: group.realmId,
    raidId: group.raidId,
    weekStart: group.weekStart,
    userId,
  });
  if (current?.groupId === group.id) throw new RaidGroupMemberAlreadyInGroupError();
  if (current && !move) throw new RaidGroupMemberAlreadyAssignedError(current.group);

  const { maxPlayers } = group.raid;
  if (maxPlayers && group.members.length >= maxPlayers) throw new RaidGroupFullError(maxPlayers);

  try {
    if (current) await groupRepo.moveMember(group, userId, role);
    else await groupRepo.addMember(group, userId, role);
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // Affecté entre-temps par une autre requête : on relit pour dire où.
    const winner = await groupRepo.findAssignment({
      realmId: group.realmId,
      raidId: group.raidId,
      weekStart: group.weekStart,
      userId,
    });
    if (winner && winner.groupId !== group.id) {
      throw new RaidGroupMemberAlreadyAssignedError(winner.group);
    }
    throw new RaidGroupMemberAlreadyInGroupError();
  }

  // Les inscriptions suivent la composition : soirées à venir seulement.
  if (current) await withdrawMemberFromUpcomingEvents(current.groupId, userId);
  await enrollMemberInUpcomingEvents(group.id, userId);

  return getGroupView(groupId);
}

/**
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidGroupMemberNotFoundError} si le joueur n'est pas dans ce groupe
 */
export async function updateGroupMemberRole(
  groupId: number,
  userId: string,
  role: string,
): Promise<RaidGroupView> {
  await loadEditableGroup(groupId);
  const { count } = await groupRepo.updateMemberRole(groupId, userId, role);
  if (count === 0) throw new RaidGroupMemberNotFoundError();
  await updateMemberRoleInUpcomingEvents(groupId, userId, role);

  return getGroupView(groupId);
}

/**
 * Retire un joueur du groupe : il redevient affectable pour ce raid cette
 * semaine, et il est désinscrit des soirées à venir du groupe.
 *
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidGroupMemberNotFoundError} si le joueur n'est pas dans ce groupe
 */
export async function removeGroupMember(groupId: number, userId: string): Promise<RaidGroupView> {
  await loadEditableGroup(groupId);
  const { count } = await groupRepo.removeMember(groupId, userId);
  if (count === 0) throw new RaidGroupMemberNotFoundError();
  await withdrawMemberFromUpcomingEvents(groupId, userId);

  return getGroupView(groupId);
}
