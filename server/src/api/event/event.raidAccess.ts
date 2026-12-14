import { EventRaidNotAvailableError } from './event.errors';
import eventRepository from './event.repository';

/**
 * Vérifie que le raid choisi pour un événement (ou une série) est de la
 * version du jeu de la guilde. La validation ne connaît que l'identifiant :
 * sans ce contrôle, une guilde WoW Forever planifierait un raid Retail, avec
 * ses difficultés et ses tailles.
 *
 * Sans raid (`null`, `undefined`), rien à vérifier.
 *
 * @throws {EventRaidNotAvailableError} raid inconnu, ou d'une autre version du jeu
 */
export async function assertRaidOfRealm(
  raidDifficultyId: number | null | undefined,
  realmId: number,
): Promise<void> {
  if (!raidDifficultyId) return;

  const scope = await eventRepository.findRaidVersionScope(raidDifficultyId, realmId);
  if (!scope.raidGameVersion || scope.raidGameVersion !== scope.realmGameVersion) {
    throw new EventRaidNotAvailableError();
  }
}
