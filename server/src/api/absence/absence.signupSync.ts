/**
 * Répercussion des absences sur les inscriptions.
 *
 * Une absence vaut pour le membre, pas pour un personnage : poser une
 * absence marque ABSENT tous ses personnages du royaume sur les événements
 * de la période, et la retirer efface ces mêmes inscriptions.
 *
 * Ces échecs ne remontent volontairement pas : une inscription impossible à
 * synchroniser ne doit pas faire échouer la pose de l'absence elle-même.
 */

import { prisma } from '../../data';
import eventRepo from '../event/event.repository';
import groupRepo from '../raid_group/raid_group.repository';
import { enrollGroupMembers } from '../raid_group/usecases/groupEvents';
import signupRepo from '../signup/signup.repository';
import type { RealmCharacter } from './absence.types';

interface SyncWindow {
  realmId: number;
  startDate: Date;
  endDate: Date;
  characters: RealmCharacter[];
  /**
   * Membre absent. Renseigné, il écarte les soirées réservées à un groupe de
   * raid dont il ne fait pas partie : il n'y est pas attendu. À la levée de
   * l'absence, il permet de le réinscrire aux soirées de ses groupes.
   */
  userId?: string;
}

interface EventRow {
  id: number;
  raidGroupId?: number | null;
  startTime?: Date | string;
}

/** La soirée est réservée à un groupe dont ce membre ne fait pas partie. */
async function isReservedForOthers(event: EventRow, userId?: string): Promise<boolean> {
  if (!event.raidGroupId || !userId) return false;
  const members = await groupRepo.findMemberUserIds(event.raidGroupId);
  return members !== null && !members.includes(String(userId));
}

export async function getUserCharactersInRealm(
  userId: string,
  realmId: number,
): Promise<RealmCharacter[]> {
  return prisma.characters.findMany({
    where: {
      userId: String(userId), // userId is stored as String in DB
      realmId,
      archived: 0,
    },
    select: { id: true, name: true },
  });
}

async function eventsInWindow(
  realmId: number,
  startDate: Date,
  endDate: Date,
): Promise<EventRow[]> {
  return (await eventRepo.findAll({ realmId, startDate, endDate })) as EventRow[];
}

export async function markCharactersAbsent(
  { realmId, startDate, endDate, characters, userId }: SyncWindow,
  reason: string | null,
): Promise<void> {
  const events = await eventsInWindow(realmId, startDate, endDate);

  for (const event of events) {
    // Soirée d'un groupe dont il n'est pas membre : il n'y est pas attendu, et
    // seule la réponse qu'il y avait donnée en candidat devient une absence.
    const candidateOnly = await isReservedForOthers(event, userId);

    for (const character of characters) {
      try {
        if (candidateOnly) {
          const response = await signupRepo.findByEventAndCharacter(event.id, character.id);
          if (!response || response.status === 'ABSENT') continue;
        }
        await signupRepo.upsert({
          eventId: event.id,
          characterId: character.id,
          status: 'ABSENT',
          absenceReason: reason,
        });
        console.log(`[Absence Service] Set ABSENT for ${character.name} on event ${event.id}`);
      } catch (error) {
        console.error(
          `[Absence Service] Failed to sync signup for event ${event.id}, character ${character.id}:`,
          (error as Error).message,
        );
      }
    }
  }
}

/**
 * Le membre est de nouveau attendu à la soirée de son groupe : il y est
 * réinscrit « présent », avec son rôle dans le groupe. Une soirée déjà
 * commencée n'est pas réécrite.
 */
async function reenrollInGroupNight(event: EventRow, userId?: string): Promise<void> {
  if (!event.raidGroupId || !userId) return;
  if (!event.startTime || new Date(event.startTime) <= new Date()) return;

  const members = await groupRepo.findMemberUserIds(event.raidGroupId);
  if (!members?.includes(String(userId))) return;

  await enrollGroupMembers(event.id, event.raidGroupId, String(userId));
}

/**
 * Retire les inscriptions ABSENT posées par une absence désormais levée.
 *
 * Une inscription au statut différent est laissée telle quelle : le membre
 * l'a modifiée lui-même entre-temps. Sur la soirée d'un de ses groupes, le
 * membre dont l'absence est retirée retrouve son inscription « présent ».
 */
export async function clearAbsentSignups({
  realmId,
  startDate,
  endDate,
  characters,
  userId,
}: SyncWindow): Promise<void> {
  const events = await eventsInWindow(realmId, startDate, endDate);

  for (const event of events) {
    let removed = 0;

    for (const character of characters) {
      try {
        const existingSignup = await signupRepo.findByEventAndCharacter(event.id, character.id);
        if (existingSignup && existingSignup.status === 'ABSENT') {
          await signupRepo.remove(event.id, character.id);
          removed += 1;
          console.log(
            `[Absence Service] Removed ABSENT signup for ${character.name} on event ${event.id}`,
          );
        }
      } catch (error) {
        console.error(
          `[Absence Service] Failed to remove signup for event ${event.id}:`,
          (error as Error).message,
        );
      }
    }

    if (removed === 0) continue;
    try {
      await reenrollInGroupNight(event, userId);
    } catch (error) {
      console.error(
        `[Absence Service] Failed to re-enroll member on event ${event.id}:`,
        (error as Error).message,
      );
    }
  }
}
