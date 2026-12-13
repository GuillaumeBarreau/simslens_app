/**
 * Appels du serveur vers l'API HTTP du bot Discord.
 *
 * Chaque appel porte le jeton interne (le bot refuse le reste) et un délai
 * maximal : sans lui, un bot muet ou ralenti par Discord laisserait la requête
 * de l'officier, ou la tâche planifiée, en attente indéfiniment.
 */

const config = require('../../shared/config');

const BOT_TIMEOUT_MS = 15000;

/**
 * Options axios d'un appel au bot.
 * @param {import('axios').AxiosRequestConfig} [overrides]
 * @returns {import('axios').AxiosRequestConfig}
 */
function botRequestConfig(overrides = {}) {
  return {
    timeout: BOT_TIMEOUT_MS,
    ...overrides,
    headers: {
      ...(overrides.headers || {}),
      ...(config.discord.token ? { 'x-internal-token': config.discord.token } : {}),
    },
  };
}

module.exports = { botRequestConfig, BOT_TIMEOUT_MS };
