/**
 * Droits des rôles de royaume (SIMS-150), en JavaScript : checkPermission.js
 * les charge par `require`, qui ne résout pas un module .ts sous vitest.
 * Les modules TypeScript passent par la façade realmRolePermissions.ts.
 *
 * Valeurs par défaut : fichiers config/permissions/role_*.json. Une guilde peut
 * les corriger (table realm_role_permissions), sauf les permissions verrouillées.
 */

const adminRole = require('./config/permissions/role_admin.json');
const guestRole = require('./config/permissions/role_guest.json');
const memberRole = require('./config/permissions/role_member.json');
const moderatorRole = require('./config/permissions/role_moderator.json');

const PERMISSIONS_BY_ROLE = {
  owner: adminRole,
  admin: adminRole,
  moderator: moderatorRole,
  member: memberRole,
  guest: guestRole,
};

/** Rôles dont une guilde règle les droits ; `owner` partage ceux de `admin`. */
const CONFIGURABLE_ROLES = ['admin', 'moderator', 'member', 'guest'];

/**
 * Permissions qu'aucune guilde ne règle : la gestion du royaume reste aux
 * owners et admins, sans quoi un réglage pourrait la donner à un membre ou la
 * retirer à tous les responsables. Valeurs de l'enum Permission (permissions.ts).
 */
const LOCKED_PERMISSIONS = new Set(['manage_realm', 'delete_realm']);

/** Toutes les permissions : chaque fichier de rôle les liste (permissionsConsistency). */
const ALL_PERMISSIONS = new Set(Object.keys(adminRole));

/** La permission existe et une guilde peut la régler. */
function isConfigurablePermission(permission) {
  return ALL_PERMISSIONS.has(permission) && !LOCKED_PERMISSIONS.has(permission);
}

/** Rôle dont on lit les droits : `owner` partage ceux de `admin`. Null si inconnu. */
function permissionRole(role) {
  if (role === 'owner') return 'admin';
  return CONFIGURABLE_ROLES.includes(role) ? role : null;
}

/** Droits par défaut d'un rôle ; vides pour un rôle absent ou inconnu. */
function defaultPermissions(role) {
  const key = permissionRole(role);
  return key ? { ...PERMISSIONS_BY_ROLE[key] } : {};
}

/**
 * Droits par défaut corrigés par les réglages de la guilde. Un réglage d'une
 * permission inconnue ou verrouillée est ignoré.
 */
function applyOverrides(defaults, overrides) {
  const permissions = { ...defaults };
  for (const { permission, granted } of overrides) {
    if (isConfigurablePermission(permission)) permissions[permission] = granted === true;
  }
  return permissions;
}

module.exports = {
  PERMISSIONS_BY_ROLE,
  CONFIGURABLE_ROLES,
  LOCKED_PERMISSIONS,
  isConfigurablePermission,
  permissionRole,
  defaultPermissions,
  applyOverrides,
};
