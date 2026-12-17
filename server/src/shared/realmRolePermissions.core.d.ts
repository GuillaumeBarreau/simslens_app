/**
 * Contrat du module, qui reste écrit en JavaScript (chargé par checkPermission.js).
 */

export type ConfigurableRole = 'admin' | 'moderator' | 'member' | 'guest';

export interface PermissionOverride {
  permission: string;
  granted: boolean;
}

export const PERMISSIONS_BY_ROLE: Record<string, Record<string, boolean>>;
export const CONFIGURABLE_ROLES: readonly ConfigurableRole[];
export const LOCKED_PERMISSIONS: ReadonlySet<string>;
export function isConfigurablePermission(permission: string): boolean;
export function permissionRole(role: string | null | undefined): ConfigurableRole | null;
export function defaultPermissions(role: string | null | undefined): Record<string, boolean>;
export function applyOverrides(
  defaults: Record<string, boolean>,
  overrides: readonly PermissionOverride[],
): Record<string, boolean>;
