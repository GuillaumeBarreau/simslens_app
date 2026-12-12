import Joi from 'joi';

import { DUNGEON_ROLES } from '../../shared/constants/roles';
import { routeId } from '../../shared/validation/routeId';
import { parseDay } from './raid_group.week';

/** Jour civil "YYYY-MM-DD", converti en `Date` à minuit UTC. */
export const dayField = Joi.string()
  .custom((value: string, helpers: Joi.CustomHelpers) => {
    const day = parseDay(value);
    return day ?? helpers.error('any.invalid');
  })
  .messages({ 'any.invalid': 'Date must use the YYYY-MM-DD format' });

const realmIdField = Joi.number().integer().positive();

const nameField = Joi.string().trim().min(1).max(60);

export const groupIdParam = Joi.object({
  id: routeId.required(),
});

export const groupMemberParam = Joi.object({
  id: routeId.required(),
  userId: Joi.string().required(),
});

export const realmScopeQuery = Joi.object({
  realmId: realmIdField.required(),
});

export const listGroupsQuery = Joi.object({
  realmId: realmIdField.required(),
  weekStart: dayField.required(),
  raidId: Joi.number().integer().positive().optional(),
});

export const createGroupSchema = Joi.object({
  realmId: realmIdField.required(),
  raidId: Joi.number().integer().positive().required(),
  weekStart: dayField.required(),
  name: nameField.optional(),
  note: Joi.string().max(500).allow('', null).optional(),
});

export const updateGroupSchema = Joi.object({
  name: nameField.optional(),
  note: Joi.string().max(500).allow('', null).optional(),
}).min(1);

const roleField = Joi.string()
  .uppercase()
  .valid(...DUNGEON_ROLES);

export const addMemberSchema = Joi.object({
  userId: Joi.string().required(),
  role: roleField.required(),
  /** Déplacement explicite : retire l'affectation du joueur à un autre groupe. */
  move: Joi.boolean().default(false),
});

export const updateMemberSchema = Joi.object({
  role: roleField.required(),
});

/** Reprise des groupes de la semaine précédente dans la semaine `weekStart`. */
export const copyPreviousWeekSchema = Joi.object({
  realmId: realmIdField.required(),
  raidId: Joi.number().integer().positive().required(),
  weekStart: dayField.required(),
});
