/**
 * Sonde de santé du conteneur (`/health`).
 *
 * Elle interroge la base : un serveur qui répond mais ne peut plus lire ses
 * données — base injoignable, mot de passe changé — ne doit pas passer pour
 * sain aux yeux de Docker et du déploiement.
 */

const { prisma } = require('../data');

const DATABASE_TIMEOUT_MS = 3000;

/** Rejette si la base ne répond pas dans le délai. */
function pingDatabase() {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('database timeout')), DATABASE_TIMEOUT_MS);
  });
  return Promise.race([prisma.$queryRaw`SELECT 1`, timeout]).finally(() => clearTimeout(timer));
}

/** @type {import('express').RequestHandler} */
async function healthCheck(req, res) {
  try {
    await pingDatabase();
    res.json({ status: 'ok', uptime: process.uptime() });
  } catch (error) {
    console.error('[Health] Database check failed:', error.message);
    res.status(503).json({ status: 'unavailable', uptime: process.uptime() });
  }
}

module.exports = { healthCheck, DATABASE_TIMEOUT_MS };
