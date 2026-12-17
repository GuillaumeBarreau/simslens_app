import type { PermissionOverride } from '../../shared/realmRolePermissions';
import type { StoredOverride } from './realm_permissions.types';

/**
 * Contrat du repository, qui reste écrit en JavaScript.
 * Voir docs/api/architecture.md pour la raison d'être de ce fichier.
 */
declare const realmPermissionsRepository: {
  findRoleOverrides(realmId: number, role: string): Promise<PermissionOverride[]>;
  findRealmOverrides(realmId: number): Promise<StoredOverride[]>;
  replaceRoleOverrides(
    realmId: number,
    role: string,
    overrides: PermissionOverride[],
  ): Promise<void>;
};

export default realmPermissionsRepository;
