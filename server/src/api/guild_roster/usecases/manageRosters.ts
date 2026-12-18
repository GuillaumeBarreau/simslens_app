import {
  GuildRosterNameTakenError,
  GuildRosterNotFoundError,
  GuildRosterOrderMismatchError,
} from '../guild_roster.errors';
import repo from '../guild_roster.repository';
import type { GuildRosterSummary, StoredRoster } from '../guild_roster.types';

const isUniqueViolation = (error: unknown) => (error as { code?: string } | null)?.code === 'P2002';

/**
 * Roster de la guilde vérifiée par checkPermission. Un roster d'une autre
 * guilde répond comme un roster inconnu.
 */
export async function loadRosterInRealm(id: number, realmId: number): Promise<StoredRoster> {
  const roster = await repo.findRoster(id);
  if (!roster || roster.realmId !== realmId) throw new GuildRosterNotFoundError();
  return roster;
}

export async function listRosters(realmId: number): Promise<GuildRosterSummary[]> {
  return repo.listRosters(realmId);
}

/** @throws {GuildRosterNameTakenError} nom déjà pris dans la guilde */
export async function createRoster(realmId: number, name: string): Promise<StoredRoster> {
  try {
    return await repo.createRoster(realmId, name);
  } catch (error) {
    if (isUniqueViolation(error)) throw new GuildRosterNameTakenError(name);
    throw error;
  }
}

/** @throws {GuildRosterNameTakenError} nom déjà pris dans la guilde */
export async function renameRoster(
  id: number,
  realmId: number,
  name: string,
): Promise<StoredRoster> {
  await loadRosterInRealm(id, realmId);
  try {
    return await repo.renameRoster(id, name);
  } catch (error) {
    if (isUniqueViolation(error)) throw new GuildRosterNameTakenError(name);
    throw error;
  }
}

/**
 * Les personnages du roster deviennent non assignés ; ses soirées et séries
 * restent, ouvertes à toute la guilde.
 */
export async function deleteRoster(id: number, realmId: number): Promise<void> {
  await loadRosterInRealm(id, realmId);
  await repo.deleteRoster(id);
}

/**
 * @param rosterIds tous les rosters de la guilde, dans le nouvel ordre
 * @throws {GuildRosterOrderMismatchError} liste incomplète ou étrangère
 */
export async function reorderRosters(
  realmId: number,
  rosterIds: number[],
): Promise<GuildRosterSummary[]> {
  const current = await repo.listRosters(realmId);
  const known = new Set(current.map((roster) => roster.id));
  if (rosterIds.length !== known.size || rosterIds.some((id) => !known.has(id))) {
    throw new GuildRosterOrderMismatchError();
  }
  await repo.reorderRosters(rosterIds);
  return repo.listRosters(realmId);
}
