export interface BnetSession {
  token: string;
  userId: string;
}

export interface ClaimCharacterInput {
  name: string;
  /** Nom de famille (version sans royaume). */
  surname?: string;
  /** Royaume (Retail) ou ruleset lu sur le profil (version sans royaume). */
  realm: string;
  region?: string;
  /** Version du jeu du personnage ; Retail par défaut. */
  gameVersion?: string;
}

export type ClaimCharacterResult =
  | { success: true; created: true; realmId: number; characterId: unknown }
  | { success: true; updated: true; characterId: number };

/** Membre du roster de guilde, tel que le front le renvoie à l'import. */
export interface GuildMember {
  name: string;
  /** Nom de famille (WoW Forever). */
  surname?: string;
  realm: { slug?: string } | string;
  classId?: number;
}

export interface ImportGuildMembersResult {
  /** Membres ajoutés au roster : créés, ou rattachés / restaurés (SIMS-152). */
  imported: number;
  ignored: number;
  failed: number;
  details: { name: string; status: string; error?: string }[];
}
