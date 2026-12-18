/**
 * Sous-roster permanent d'une guilde (SIMS-159) : Roster 1, Roster 2…
 * Un personnage est dans un roster au plus (`characters.rosterId`).
 */
export interface GuildRoster {
  id: number;
  name: string;
  /** Ordre d'affichage, croissant. */
  position: number;
}

/** Roster listé avec le nombre de ses personnages actifs (non archivés). */
export interface GuildRosterSummary extends GuildRoster {
  characterCount: number;
}

export interface StoredRoster extends GuildRoster {
  realmId: number;
}

export interface AssignCharactersResult {
  /** Personnages dont le roster a été écrit. */
  assigned: number;
}
