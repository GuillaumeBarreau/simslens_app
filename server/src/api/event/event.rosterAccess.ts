import { loadRosterInRealm } from '../guild_roster/usecases';

/**
 * Vérifie que le roster choisi pour une soirée (ou une série) est de la guilde
 * (SIMS-159). La validation ne connaît que l'identifiant : sans ce contrôle, une
 * soirée serait rattachée au roster d'une autre guilde.
 *
 * Sans roster (`null`, `undefined`), rien à vérifier.
 *
 * @throws {GuildRosterNotFoundError} roster inconnu, ou d'une autre guilde
 */
export async function assertRosterOfRealm(
  rosterId: number | null | undefined,
  realmId: number,
): Promise<void> {
  if (!rosterId) return;
  await loadRosterInRealm(rosterId, realmId);
}
