/**
 * Droits en vigueur d'un rôle dans une guilde (SIMS-150) : les valeurs par
 * défaut des fichiers role_*.json, corrigées par les réglages de la guilde.
 *
 * Lu par checkPermission pour chaque route protégée, et par
 * `GET /realms/:id/my-permissions` pour l'affichage. En JavaScript : chargé
 * par checkPermission.js.
 */

const {
  applyOverrides,
  defaultPermissions,
  permissionRole,
} = require('../../shared/realmRolePermissions.core');
const realmPermissionsRepo = require('./realm_permissions.repository');

async function getRealmRolePermissions(realmId, role) {
  const key = permissionRole(role);
  if (!key) return {};
  const overrides = await realmPermissionsRepo.findRoleOverrides(realmId, key);
  return applyOverrides(defaultPermissions(key), overrides);
}

module.exports = { getRealmRolePermissions };
