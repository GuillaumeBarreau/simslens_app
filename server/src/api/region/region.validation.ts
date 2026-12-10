import Joi from 'joi';

import { DEFAULT_GAME_VERSION, GAME_VERSION_IDS } from '../../shared/gameVersions';

/** Régions et serveurs d'une version du jeu (Retail par défaut). */
export const listRegionsQuery = Joi.object({
  gameVersion: Joi.string()
    .valid(...GAME_VERSION_IDS)
    .default(DEFAULT_GAME_VERSION),
});
