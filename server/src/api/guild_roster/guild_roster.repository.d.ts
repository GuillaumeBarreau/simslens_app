import type { GuildRosterSummary, StoredRoster } from './guild_roster.types';

/**
 * Contrat du repository, qui reste écrit en JavaScript.
 * Voir docs/api/architecture.md pour la raison d'être de ce fichier.
 */
declare const guildRosterRepository: {
  listRosters(realmId: number): Promise<GuildRosterSummary[]>;
  findRoster(id: number): Promise<StoredRoster | null>;
  createRoster(realmId: number, name: string): Promise<StoredRoster>;
  renameRoster(id: number, name: string): Promise<StoredRoster>;
  deleteRoster(id: number): Promise<void>;
  reorderRosters(rosterIds: number[]): Promise<void>;
  findCharacterIdsInRealm(realmId: number, characterIds: number[]): Promise<number[]>;
  assignCharacters(
    realmId: number,
    characterIds: number[],
    rosterId: number | null,
  ): Promise<number>;
};

export default guildRosterRepository;
