import Joi from 'joi';

import { ALL_REGION_CODES, GAME_VERSION_IDS } from '../../shared/gameVersions';

/** Codes de région de toutes les versions du jeu (registre). */
export const REGIONS = ALL_REGION_CODES;

const gameVersionField = Joi.string()
  .valid(...GAME_VERSION_IDS)
  .optional();

/**
 * La région est validée sans être réécrite.
 *
 * Chaque handler gère sa propre casse : le service construit des hôtes et
 * des namespaces en minuscules (`profile-${region}`) tandis que claimByBnet
 * repasse la valeur en majuscules. Un `.valid().insensitive()` normaliserait
 * la valeur et casserait l'un des deux.
 */
const REGION_PATTERN = new RegExp(`^(${REGIONS.join('|')})$`, 'i');

const regionField = Joi.string()
  .trim()
  .pattern(REGION_PATTERN)
  .messages({
    'string.pattern.base': `region must be one of: ${REGIONS.join(', ')}`,
  });

export const listCharactersQuery = Joi.object({
  region: regionField.optional(),
  gameVersion: gameVersionField,
});

export const claimCharacterSchema = Joi.object({
  name: Joi.string().trim().min(1).required().messages({
    'any.required': 'Name and Realm are required',
    'string.empty': 'Name and Realm are required',
  }),
  realm: Joi.string().trim().min(1).required().messages({
    'any.required': 'Name and Realm are required',
    'string.empty': 'Name and Realm are required',
  }),
  region: regionField.optional(),
  surname: Joi.string().trim().allow('').max(64).optional(),
  gameVersion: gameVersionField,
});

export const guildRosterQuery = Joi.object({
  realm: Joi.string().trim().min(1).required().messages({
    'any.required': 'Realm and Guild name are required',
    'string.empty': 'Realm and Guild name are required',
  }),
  guild: Joi.string().trim().min(1).required().messages({
    'any.required': 'Realm and Guild name are required',
    'string.empty': 'Realm and Guild name are required',
  }),
  region: regionField.optional(),
  realmId: Joi.number().integer().positive().required(),
});

export const importGuildMembersSchema = Joi.object({
  members: Joi.array().items(Joi.object().unknown(true)).required().messages({
    'array.base': 'Members must be an array',
    'any.required': 'Members must be an array',
  }),
  region: regionField.optional(),
  realmId: Joi.number().integer().positive().required(),
});
