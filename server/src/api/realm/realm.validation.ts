import Joi from 'joi';

import {
  DEFAULT_GAME_VERSION,
  GAME_VERSION_IDS,
  selectableRegionsOf,
} from '../../shared/gameVersions';
import { REALM_OWNER_ROLES } from './realm.constants';

/** Version du jeu (retail, forever) ; Retail si absente. */
export const gameVersionField = Joi.string()
  .valid(...GAME_VERSION_IDS)
  .default(DEFAULT_GAME_VERSION);

export const realmIdParam = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'Realm ID must be a number',
    'any.required': 'Realm ID is required',
  }),
  // realm.routes recopie :id dans :realmId avant checkPermission
  realmId: Joi.any().optional(),
});

export const realmOwnerParam = realmIdParam.keys({
  ownerId: Joi.string().required(),
});

/** Régions proposées par chaque version du registre ; Retail sans version. */
const regionOfVersion = Joi.when('gameVersion', {
  switch: GAME_VERSION_IDS.map((id) => ({
    is: id,
    then: Joi.string()
      .valid(...selectableRegionsOf(id))
      .required(),
  })),
  otherwise: Joi.string()
    .valid(...selectableRegionsOf(DEFAULT_GAME_VERSION))
    .required(),
});

/**
 * Retail : royaume nommé. Forever : le serveur est un ruleset (« rp »,
 * « pvp »…, 2 lettres au moins), revérifié par le usecase dans le registre.
 */
export const createRealmSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  server: Joi.string().trim().min(2).max(100).required(),
  gameVersion: gameVersionField,
  region: regionOfVersion,
});

export const checkRealmQuery = Joi.object({
  gameVersion: gameVersionField,
});

export const addCharacterSchema = Joi.object({
  characterId: Joi.number().integer().positive().required().messages({
    'any.required': 'characterId is required',
  }),
});

export const addOwnerSchema = Joi.object({
  ownerId: Joi.string().required().messages({
    'any.required': 'ownerId and role are required',
  }),
  role: Joi.string()
    .valid(...REALM_OWNER_ROLES)
    .required()
    .messages({
      'any.required': 'ownerId and role are required',
      'any.only': `Invalid role. Must be ${REALM_OWNER_ROLES.join(', ')}`,
    }),
});

/** Délais exprimés en heures : un mois au plus (cf. manageRealmSettings). */
const hoursField = Joi.number().integer().min(0).max(720);

/** Identifiant Discord (snowflake) ; vide ou null pour le retirer. */
const discordIdField = Joi.string().trim().allow('', null);

/**
 * Réglages modifiables d'un royaume. Les autres clés sont retirées
 * (stripUnknown), comme le usecase ne reprenait que ces champs.
 */
export const updateSettingsSchema = Joi.object({
  discordGuildId: discordIdField,
  discordRaidCategoryId: discordIdField,
  signupLockHours: hoursField,
  signupReminderHours: hoursField,
  confirmReminderHours: hoursField,
  // Nom IANA (« Europe/Paris ») ; son existence est vérifiée par le usecase.
  timezone: Joi.string().trim().min(1).max(64),
  // Wishlists verrouillées par les officiers (SIMS-149).
  wishlistLocked: Joi.boolean(),
});

export const updateOwnerRoleSchema = Joi.object({
  role: Joi.string()
    .valid(...REALM_OWNER_ROLES)
    .required()
    .messages({
      'any.required': 'role is required',
      'any.only': `Invalid role. Must be ${REALM_OWNER_ROLES.join(', ')}`,
    }),
});
