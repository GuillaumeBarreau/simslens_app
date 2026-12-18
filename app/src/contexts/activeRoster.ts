/**
 * Roster actif de la navbar (SIMS-159) : `null` montre toute la guilde, un id
 * ne montre que les personnages de ce roster. Le choix est retenu par guilde.
 */
export type ActiveRosterId = number | null;

const storageKey = (realmId: number) => `activeRoster:${realmId}`;

export function readStoredRoster(realmId: number | undefined): ActiveRosterId {
  if (!realmId) return null;
  try {
    const stored = Number(localStorage.getItem(storageKey(realmId)));
    return Number.isInteger(stored) && stored > 0 ? stored : null;
  } catch {
    return null;
  }
}

export function storeRoster(realmId: number | undefined, rosterId: ActiveRosterId): void {
  if (!realmId) return;
  try {
    if (rosterId === null) localStorage.removeItem(storageKey(realmId));
    else localStorage.setItem(storageKey(realmId), String(rosterId));
  } catch {
    // Stockage indisponible (navigation privée) : le choix vaut pour la session.
  }
}

/**
 * Un roster retenu puis supprimé (ou d'une autre guilde) revient à toute la
 * guilde. Tant que les rosters se chargent, le choix retenu est gardé pour ne
 * pas afficher toute la guilde un instant.
 */
export function resolveActiveRoster(
  rosterId: ActiveRosterId,
  rosters: ReadonlyArray<{ id: number }> | undefined,
): ActiveRosterId {
  if (rosterId === null || !rosters) return rosterId;
  return rosters.some((roster) => roster.id === rosterId) ? rosterId : null;
}

export function belongsToRoster(
  activeRosterId: ActiveRosterId,
  rosterId: number | null | undefined,
): boolean {
  return activeRosterId === null || rosterId === activeRosterId;
}

export function filterByRoster<T>(
  items: readonly T[],
  activeRosterId: ActiveRosterId,
  rosterIdOf: (item: T) => number | null | undefined,
): T[] {
  if (activeRosterId === null) return [...items];
  return items.filter((item) => rosterIdOf(item) === activeRosterId);
}

/**
 * Soirée affichée avec le roster actif : la sienne, ou une soirée de toute la
 * guilde (sans roster), qui concerne aussi ce roster.
 */
export function concernsRoster(
  activeRosterId: ActiveRosterId,
  eventRosterId: number | null | undefined,
): boolean {
  return activeRosterId === null || !eventRosterId || eventRosterId === activeRosterId;
}
