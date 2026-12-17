import express from 'express';

import * as controller from './realm_permissions.controller';

const router = express.Router();

const checkPermission = require('../../middleware/checkPermission');
const { Permission } = require('../../shared/config/permissions/permissions');
const { validateBody, validateParams } = require('../../shared/middleware/validate');
const {
  realmIdParam,
  roleParams,
  updateRolePermissionsBody,
} = require('./realm_permissions.validation');

// Droits des rôles propres à la guilde (SIMS-150) : réservés à `manage_realm`,
// permission qu'aucun réglage ne donne ni ne retire (owner et admin).
router.get(
  '/:realmId',
  checkPermission(Permission.MANAGE_REALM),
  validateParams(realmIdParam),
  controller.getPermissions,
);

router.put(
  '/:realmId/roles/:role',
  checkPermission(Permission.MANAGE_REALM),
  validateParams(roleParams),
  validateBody(updateRolePermissionsBody),
  controller.updateRolePermissions,
);

router.delete(
  '/:realmId/roles/:role',
  checkPermission(Permission.MANAGE_REALM),
  validateParams(roleParams),
  controller.resetRolePermissions,
);

module.exports = router;
