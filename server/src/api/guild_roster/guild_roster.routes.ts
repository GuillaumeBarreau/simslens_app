import express from 'express';

import * as controller from './guild_roster.controller';

const router = express.Router();

const checkPermission = require('../../middleware/checkPermission');
const { Permission } = require('../../shared/config/permissions/permissions');
const { validateBody, validateParams, validateQuery } = require('../../shared/middleware/validate');
const {
  assignCharactersBody,
  createRosterBody,
  realmQuery,
  renameRosterBody,
  reorderRostersBody,
  rosterIdParam,
} = require('./guild_roster.validation');

// Sous-rosters de la guilde (SIMS-159). Lecture : tout membre ou invité qui
// s'inscrit aux soirées (sélecteur de la barre de navigation). Écriture :
// gestion du roster (officiers). Le royaume vient de ?realmId ou du corps.
router.get(
  '/',
  checkPermission(Permission.SIGNUP_EVENT),
  validateQuery(realmQuery),
  controller.list,
);

router.post(
  '/',
  checkPermission(Permission.EDIT_ROSTER),
  validateBody(createRosterBody),
  controller.create,
);

// Routes nommées avant /:id.
router.put(
  '/order',
  checkPermission(Permission.EDIT_ROSTER),
  validateBody(reorderRostersBody),
  controller.reorder,
);

router.put(
  '/assignments',
  checkPermission(Permission.EDIT_ROSTER),
  validateBody(assignCharactersBody),
  controller.assign,
);

router.put(
  '/:id',
  checkPermission(Permission.EDIT_ROSTER),
  validateParams(rosterIdParam),
  validateBody(renameRosterBody),
  controller.rename,
);

router.delete(
  '/:id',
  checkPermission(Permission.EDIT_ROSTER),
  validateParams(rosterIdParam),
  controller.remove,
);

module.exports = router;
