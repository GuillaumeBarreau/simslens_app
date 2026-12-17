/** Contrat du module, qui reste écrit en JavaScript (chargé par checkPermission.js). */
export function getRealmRolePermissions(
  realmId: number,
  role: string | null | undefined,
): Promise<Record<string, boolean>>;
