import type { RegionEntity, ServerEntity } from './region.types';

/**
 * Contrat du repository, qui reste écrit en JavaScript.
 * Voir docs/api/architecture.md pour la raison d'être de ce fichier.
 */
declare const regionRepository: {
  getAllRegions(): Promise<RegionEntity[]>;
  getServersByRegion(region: string, gameVersion?: string): Promise<ServerEntity[]>;
  getAllServers(gameVersion?: string): Promise<ServerEntity[]>;
};

export default regionRepository;
