import express from 'express';

import * as controller from './raid_group.controller';
import { requireGroupInRealm } from './raid_group.middleware';

const router = express.Router();

const checkPermission = require('../../middleware/checkPermission');
const { Permission } = require('../../shared/config/permissions/permissions');
const { validateBody, validateParams, validateQuery } = require('../../shared/middleware/validate');
const {
  groupIdParam,
  groupMemberParam,
  realmScopeQuery,
  listGroupsQuery,
  createGroupSchema,
  updateGroupSchema,
  addMemberSchema,
  updateMemberSchema,
  copyPreviousWeekSchema,
} = require('./raid_group.validation');

// Lecture (SIGNUP_EVENT) : tout joueur du royaume voit les groupes et leurs
// soirées. Écriture (MANAGE_SIGNUPS) : officiers, comme pour les inscriptions.
// checkPermission est écrit sur chaque route : routeGuards.test.ts le cherche là.

router.get(
  '/',
  checkPermission(Permission.SIGNUP_EVENT),
  validateQuery(listGroupsQuery),
  controller.list,
);

router.get(
  '/:id',
  checkPermission(Permission.SIGNUP_EVENT),
  validateParams(groupIdParam),
  validateQuery(realmScopeQuery),
  requireGroupInRealm,
  controller.getById,
);

router.post(
  '/',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateBody(createGroupSchema),
  controller.create,
);

router.post(
  '/copy-previous-week',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateBody(copyPreviousWeekSchema),
  controller.copyPreviousWeek,
);

router.put(
  '/:id',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateParams(groupIdParam),
  validateQuery(realmScopeQuery),
  validateBody(updateGroupSchema),
  requireGroupInRealm,
  controller.update,
);

router.delete(
  '/:id',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateParams(groupIdParam),
  validateQuery(realmScopeQuery),
  requireGroupInRealm,
  controller.remove,
);

router.post(
  '/:id/members',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateParams(groupIdParam),
  validateQuery(realmScopeQuery),
  validateBody(addMemberSchema),
  requireGroupInRealm,
  controller.addMember,
);

router.patch(
  '/:id/members/:userId',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateParams(groupMemberParam),
  validateQuery(realmScopeQuery),
  validateBody(updateMemberSchema),
  requireGroupInRealm,
  controller.updateMember,
);

router.delete(
  '/:id/members/:userId',
  checkPermission(Permission.MANAGE_SIGNUPS),
  validateParams(groupMemberParam),
  validateQuery(realmScopeQuery),
  requireGroupInRealm,
  controller.removeMember,
);

module.exports = router;
