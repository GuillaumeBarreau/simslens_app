import Joi from 'joi';

import { routeId } from '../../shared/validation/routeId';

const positiveId = Joi.number().integer().positive();
const rosterName = Joi.string().trim().min(1).max(60);

/** Royaume vérifié par checkPermission, lu dans la requête. */
export const realmQuery = Joi.object({
  realmId: routeId.required(),
});

export const rosterIdParam = Joi.object({
  id: routeId.required(),
});

export const createRosterBody = Joi.object({
  realmId: positiveId.required(),
  name: rosterName.required(),
});

export const renameRosterBody = Joi.object({
  name: rosterName.required(),
});

/** Nouvel ordre : tous les rosters de la guilde, chacun une fois. */
export const reorderRostersBody = Joi.object({
  realmId: positiveId.required(),
  rosterIds: Joi.array().items(positiveId).unique().min(1).required(),
});

/** `rosterId: null` retire les personnages de leur roster. */
export const assignCharactersBody = Joi.object({
  realmId: positiveId.required(),
  characterIds: Joi.array().items(positiveId).unique().min(1).max(500).required(),
  rosterId: positiveId.allow(null).required(),
});
