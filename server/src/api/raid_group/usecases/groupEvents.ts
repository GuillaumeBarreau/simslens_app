/**
 * Soirées du calendrier réservées à un groupe de raid (SIMS-098).
 *
 * Les officiers composent les groupes ; une soirée liée à un groupe inscrit
 * ses membres « présent », et suit ensuite la composition : un joueur ajouté
 * est inscrit aux soirées à venir, un joueur retiré ou déplacé en est
 * désinscrit. Personne ne rejoint un groupe en s'inscrivant à une soirée.
 */

import eventService from '../../event/event.service';
import {
  RaidEventOutsideGroupWeekError,
  RaidEventReservedError,
  RaidGroupNotFoundError,
  RaidWeekClosedError,
} from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import { isInstantInWeek, isWeekClosed } from '../raid_group.week';

/**
 * Vérifie qu'une soirée peut être liée au groupe.
 *
 * @throws {RaidGroupNotFoundError} groupe absent, ou d'un autre royaume
 * @throws {RaidWeekClosedError} semaine du groupe terminée
 * @throws {RaidEventOutsideGroupWeekError} soirée hors de la semaine du groupe
 */
export async function assertEventLinkable(
  realmId: number,
  groupId: number,
  startTime: Date,
): Promise<void> {
  const group = await groupRepo.findById(groupId);
  if (!group || group.realmId !== realmId) throw new RaidGroupNotFoundError();
  if (isWeekClosed(group.weekStart)) throw new RaidWeekClosedError();
  if (!isInstantInWeek(startTime, group.weekStart)) throw new RaidEventOutsideGroupWeekError();
}

/**
 * Inscrit « présent » les membres du groupe qui n'ont encore aucune
 * inscription à la soirée. Une inscription existante (absence déclarée,
 * retard, autre personnage) n'est jamais écrasée. Un membre sans personnage
 * validé dans la guilde ne peut pas être inscrit : il est ignoré.
 *
 * @param onlyUserId limite l'inscription à ce membre
 * @returns nombre d'inscriptions créées
 */
export async function enrollGroupMembers(
  eventId: number,
  groupId: number,
  onlyUserId?: string,
): Promise<number> {
  const group = await groupRepo.findById(groupId);
  if (!group) return 0;

  const alreadySignedUp = new Set(await groupRepo.findSignedUpUserIds(eventId));
  const members = group.members.filter(
    (member) =>
      !alreadySignedUp.has(member.userId) && (!onlyUserId || member.userId === onlyUserId),
  );
  const characters = await groupRepo.findDefaultCharacters(
    group.realmId,
    members.map((member) => member.userId),
  );

  const signups = members.flatMap((member) => {
    const characterId = characters.get(member.userId);
    return characterId
      ? [{ eventId, characterId, status: 'PRESENT' as const, role: member.role }]
      : [];
  });
  const { count } = await groupRepo.createSignups(signups);
  return count;
}

/** Un joueur rejoint le groupe : il est inscrit à ses soirées à venir. */
export async function enrollMemberInUpcomingEvents(groupId: number, userId: string): Promise<void> {
  const eventIds = await groupRepo.findUpcomingEventIds(groupId, new Date());
  for (const eventId of eventIds) {
    await enrollGroupMembers(eventId, groupId, userId);
  }
  refreshDiscordRosters(eventIds);
}

/**
 * Un joueur quitte le groupe : il est désinscrit de ses soirées à venir. Les
 * soirées passées gardent leurs inscriptions (présences, historique).
 */
export async function withdrawMemberFromUpcomingEvents(
  groupId: number,
  userId: string,
): Promise<void> {
  const eventIds = await groupRepo.findUpcomingEventIds(groupId, new Date());
  await groupRepo.removeUserSignups(eventIds, userId);
  refreshDiscordRosters(eventIds);
}

/** Le rôle d'un membre change : ses inscriptions à venir le reprennent. */
export async function updateMemberRoleInUpcomingEvents(
  groupId: number,
  userId: string,
  role: string,
): Promise<void> {
  const eventIds = await groupRepo.findUpcomingEventIds(groupId, new Date());
  await groupRepo.updateUserSignupRole(eventIds, userId, role);
  refreshDiscordRosters(eventIds);
}

/**
 * Refuse l'inscription à une soirée réservée à un groupe dont le compte n'est
 * pas membre. Une soirée sans groupe est ouverte à tous.
 *
 * @returns le rôle du membre dans le groupe — c'est lui qui vaut pour la
 *   soirée, pas celui de la spécialisation — ou null si la soirée est ouverte.
 * @throws {RaidEventReservedError}
 */
export async function assertSignupAllowed(
  eventId: number,
  userId: string | null,
): Promise<string | null> {
  const group = await groupRepo.findEventGroup(eventId);
  if (!group) return null;
  const role = userId ? await groupRepo.findMemberRole(group.id, userId) : null;
  if (!role) throw new RaidEventReservedError(group);
  return role;
}

/**
 * Met à jour l'annonce Discord des soirées, sans bloquer ni faire échouer
 * l'opération.
 */
function refreshDiscordRosters(eventIds: number[]): void {
  for (const eventId of eventIds) {
    Promise.resolve(eventService.syncRosterToDiscord?.(eventId)).catch((error: Error) =>
      console.error('[Raid Group] Discord roster sync failed:', error.message),
    );
  }
}
