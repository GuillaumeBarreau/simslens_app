import {
  InvalidWeekStartError,
  NoGroupsToCopyError,
  RaidGroupNameTakenError,
  RaidNotAvailableError,
  RaidWeekClosedError,
  RaidWeekNotEmptyError,
} from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import type {
  CopyPreviousWeekInput,
  CreateRaidGroupInput,
  ListRaidGroupsFilters,
  RaidGroupView,
  UpdateRaidGroupInput,
} from '../raid_group.types';
import { addDays, isWeekClosed, isWeekStart } from '../raid_group.week';
import { getGroupView, isUniqueViolation, loadEditableGroup, toGroupView } from './groupView';

/** Groupes d'une semaine, y compris passée : l'historique reste consultable. */
export async function listGroups(filters: ListRaidGroupsFilters): Promise<RaidGroupView[]> {
  if (!isWeekStart(filters.weekStart)) throw new InvalidWeekStartError();
  const groups = await groupRepo.findAll(filters);
  return groups.map((group) => toGroupView(group));
}

export async function getGroup(id: number): Promise<RaidGroupView> {
  return getGroupView(id);
}

export async function groupBelongsToRealm(id: number, realmId: number): Promise<boolean> {
  return groupRepo.belongsToRealm(id, realmId);
}

/** Premier « Group N » libre parmi les noms déjà pris. */
export function nextGroupName(existingNames: string[]): string {
  const taken = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  let index = 1;
  while (taken.has(`group ${index}`) || taken.has(`groupe ${index}`)) index += 1;
  return `Groupe ${index}`;
}

/**
 * Crée un groupe pour un raid et une semaine. Sans nom, il s'appelle
 * « Groupe N ».
 *
 * @throws {InvalidWeekStartError} si weekStart n'est pas un jour de reset
 * @throws {RaidWeekClosedError} si la semaine est terminée
 * @throws {RaidNotAvailableError} si le raid n'est pas jouable par la guilde
 * @throws {RaidGroupNameTakenError} si le nom est déjà pris ce raid, cette semaine
 */
export async function createGroup(input: CreateRaidGroupInput): Promise<RaidGroupView> {
  const { realmId, raidId, weekStart } = input;
  if (!isWeekStart(weekStart)) throw new InvalidWeekStartError();
  if (isWeekClosed(weekStart)) throw new RaidWeekClosedError();

  const [gameVersion, raid] = await Promise.all([
    groupRepo.findRealmGameVersion(realmId),
    groupRepo.findRaid(raidId),
  ]);
  if (!gameVersion || !raid || raid.gameVersion !== gameVersion || raid.status !== 'released') {
    throw new RaidNotAvailableError();
  }

  const existingNames = await groupRepo.findGroupNames({ realmId, raidId, weekStart });
  const name = input.name?.trim() || nextGroupName(existingNames);
  if (existingNames.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
    throw new RaidGroupNameTakenError(name);
  }

  try {
    const group = await groupRepo.create({
      realmId,
      raidId,
      weekStart,
      name,
      note: input.note || null,
      createdBy: input.createdBy,
    });
    return toGroupView(group);
  } catch (error) {
    // Deux officiers créent le même nom en même temps : l'index unique tranche.
    if (isUniqueViolation(error)) throw new RaidGroupNameTakenError(name);
    throw error;
  }
}

/**
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 * @throws {RaidGroupNameTakenError} si le nouveau nom est déjà pris
 */
export async function updateGroup(id: number, input: UpdateRaidGroupInput): Promise<RaidGroupView> {
  const group = await loadEditableGroup(id);

  const changes: UpdateRaidGroupInput = {};
  if (input.note !== undefined) changes.note = input.note || null;
  if (input.name !== undefined) {
    const name = input.name.trim();
    const otherNames = (await groupRepo.findGroupNames(group)).filter(
      (existing) => existing !== group.name,
    );
    if (otherNames.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
      throw new RaidGroupNameTakenError(name);
    }
    changes.name = name;
  }

  try {
    return toGroupView(await groupRepo.update(id, changes));
  } catch (error) {
    if (isUniqueViolation(error)) throw new RaidGroupNameTakenError(changes.name ?? group.name);
    throw error;
  }
}

/**
 * Supprime un groupe : ses joueurs redeviennent affectables à un autre groupe
 * du même raid. Ses soirées restent au calendrier, sans lien : elles
 * redeviennent ouvertes à tous et gardent leurs inscriptions.
 *
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 */
export async function removeGroup(id: number): Promise<void> {
  await loadEditableGroup(id);
  await groupRepo.remove(id);
}

/**
 * Reprend dans une semaine les groupes de la semaine précédente pour un raid :
 * mêmes noms, mêmes notes, mêmes membres et rôles. Les soirées ne sont pas
 * reprises, et les joueurs qui ont quitté la guilde sont écartés.
 *
 * @throws {InvalidWeekStartError} si weekStart n'est pas un jour de reset
 * @throws {RaidWeekClosedError} si la semaine visée est terminée
 * @throws {RaidWeekNotEmptyError} si elle a déjà des groupes pour ce raid
 * @throws {NoGroupsToCopyError} si la semaine précédente n'en a aucun
 */
export async function copyPreviousWeek(input: CopyPreviousWeekInput): Promise<RaidGroupView[]> {
  const { realmId, raidId, weekStart, createdBy } = input;
  if (!isWeekStart(weekStart)) throw new InvalidWeekStartError();
  if (isWeekClosed(weekStart)) throw new RaidWeekClosedError();

  const [existing, previous] = await Promise.all([
    groupRepo.findAll({ realmId, raidId, weekStart }),
    groupRepo.findAll({ realmId, raidId, weekStart: addDays(weekStart, -7) }),
  ]);
  if (existing.length > 0) throw new RaidWeekNotEmptyError();
  if (previous.length === 0) throw new NoGroupsToCopyError();

  const stillInRealm = await groupRepo.findRealmUserIds(
    realmId,
    previous.flatMap((group) => group.members.map((member) => member.userId)),
  );

  try {
    await groupRepo.copyGroups({
      realmId,
      raidId,
      weekStart,
      createdBy,
      groups: previous.map((group) => ({
        name: group.name,
        note: group.note,
        members: group.members
          .filter((member) => stillInRealm.has(member.userId))
          .map(({ userId, role }) => ({ userId, role })),
      })),
    });
  } catch (error) {
    // Un autre officier a créé un groupe du même nom entre-temps.
    if (isUniqueViolation(error)) throw new RaidWeekNotEmptyError();
    throw error;
  }

  return listGroups({ realmId, raidId, weekStart });
}
