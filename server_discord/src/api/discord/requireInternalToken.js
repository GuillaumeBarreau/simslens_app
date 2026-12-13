import { timingSafeEqual } from 'node:crypto';

import config from '../../Base/config.js';

/**
 * Réserve l'API HTTP du bot au serveur SimsLens.
 *
 * Ces routes publient des messages, mentionnent des joueurs et suppriment des
 * salons avec le compte du bot : sans contrôle, quiconque atteint le port du
 * bot pourrait le faire. Le serveur envoie `x-internal-token`, égal au jeton du
 * bot — le secret que les deux services partagent déjà dans l'autre sens.
 *
 * @type {import('express').RequestHandler}
 */
export function requireInternalToken(req, res, next) {
  const expected = config.token;
  const received = req.get('x-internal-token');

  if (!expected) {
    console.error('[Discord API] Bot token missing: every request is refused');
    return res.status(503).json({ error: 'not_configured' });
  }

  if (!received || !sameToken(expected, received)) {
    console.warn(`[Discord API] Refused ${req.method} ${req.originalUrl}: bad internal token`);
    return res.status(403).json({ error: 'forbidden' });
  }

  return next();
}

/** Comparaison à temps constant ; faux si les longueurs diffèrent. */
function sameToken(expected, received) {
  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(received));
  return a.length === b.length && timingSafeEqual(a, b);
}
