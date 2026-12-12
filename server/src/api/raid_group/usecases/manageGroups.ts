import {
  InvalidWeekStartError,
  RaidGroupNameTakenError,
  RaidNotAvailableError,
  RaidWeekClosedError,
} from '../raid_group.errors';
import groupRepo from '../raid_group.repository';
import type {
  CreateRaidGroupInput,
  ListRaidGroupsFilters,
  RaidGroupView,
  UpdateRaidGroupInput,
} from '../raid_group.types';
import { isWeekClosed, isWeekStart } from '../raid_group.week';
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
 * du même raid, ses sessions disparaissent.
 *
 * @throws {RaidWeekClosedError} si la semaine du groupe est terminée
 */
export async function removeGroup(id: number): Promise<void> {
  await loadEditableGroup(id);
  await groupRepo.remove(id);
}
