/**
 * Sous-roster de la guilde (SIMS-159) : « Roster 1 », « Roster 2 »… Chaque
 * personnage appartient au plus à un roster ; une soirée peut lui être réservée.
 */
export interface GuildRoster {
  id: number;
  name: string;
  position: number;
  /** Personnages actifs (non archivés) assignés au roster. */
  characterCount: number;
}

export interface AssignCharactersPayload {
  realmId: number;
  characterIds: number[];
  /** `null` retire les personnages de leur roster. */
  rosterId: number | null;
}
