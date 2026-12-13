import { RaidGroupNotFoundError, RaidWeekClosedError } from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import type {
  RaidGroupEventRecord,
  RaidGroupEventResponse,
  RaidGroupRecord,
  RaidGroupView,
} from '../raid_group.types';
import { addDays, formatDay, isWeekClosed } from '../raid_group.week';

/** Erreur Prisma « contrainte d'unicité violée ». */
export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'P2002';
}

/** Réponses à une soirée ; un personnage sans compte n'est le candidat de personne. */
function toResponses(
  signups: RaidGroupEventRecord['signups'],
  memberIds: Set<string>,
): RaidGroupEventResponse[] {
  return signups.flatMap((signup) => {
    if (!signup.character.userId) return [];
    const userId = String(signup.character.userId);
    return [
      {
        userId,
        characterId: signup.characterId ?? null,
        status: signup.status,
        role: signup.role ?? null,
        lateTime: signup.status === 'LATE' ? (signup.lateTime ?? null) : null,
        isMember: memberIds.has(userId),
      },
    ];
  });
}

export function toGroupView(group: RaidGroupRecord, now: Date = new Date()): RaidGroupView {
  const memberIds = new Set(group.members.map((member) => String(member.userId)));

  return {
    id: group.id,
    realmId: group.realmId,
    raidId: group.raidId,
    weekStart: formatDay(group.weekStart),
    weekEnd: formatDay(addDays(group.weekStart, 6)),
    closed: isWeekClosed(group.weekStart, now),
    name: group.name,
    note: group.note,
    raid: group.raid,
    members: group.members.map(({ id, userId, role }) => ({ id, userId, role })),
    events: group.events.map(({ id, title, startTime, endTime, status, signups }) => ({
      id,
      title,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      status,
      absentUserIds: signups
        .filter(
          (signup) =>
            signup.status === 'ABSENT' &&
            signup.character.userId &&
            memberIds.has(String(signup.character.userId)),
        )
        .map((signup) => String(signup.character.userId)),
      responses: toResponses(signups, memberIds),
    })),
  };
}

/** @throws {RaidGroupNotFoundError} */
export async function loadGroup(id: number): Promise<RaidGroupRecord> {
  const group = await groupRepo.findById(id);
  if (!group) throw new RaidGroupNotFoundError();
  return group;
}

/**
 * Charge un groupe que l'on s'apprête à modifier.
 *
 * @throws {RaidGroupNotFoundError}
 * @throws {RaidWeekClosedError} si sa semaine est terminée (archive)
 */
export async function loadEditableGroup(id: number): Promise<RaidGroupRecord> {
  const group = await loadGroup(id);
  if (isWeekClosed(group.weekStart)) throw new RaidWeekClosedError();
  return group;
}

export async function getGroupView(id: number): Promise<RaidGroupView> {
  return toGroupView(await loadGroup(id));
}
