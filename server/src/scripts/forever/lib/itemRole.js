/**
 * Rôle auquel un objet WoW Forever s'adresse, d'après le texte de son infobulle
 * Wowhead Forever (SIMS-126). Logique pure, testée.
 *
 * - `tank`   : défense, esquive, parade, blocage ;
 * - `healer` : « Increases healing done by up to » (soins seuls) ;
 * - `dps`    : tout autre objet qui a des statistiques ou un effet, et toute arme.
 *   Un objet « dégâts et soins » est donc un objet de DPS ;
 * - `null`   : objet sans statistique (jeton de set, objet de quête).
 *
 * Sondée le 2026-12-16 sur les 192 objets de raid : 39 soin, 22 tank, 131 DPS
 * ou sans rôle, aucun objet à la fois soin et tank. Si un objet cumulait les
 * deux, la défense l'emporte (une pièce de tank peut porter un peu de soin).
 */

const ITEM_ROLES = ['tank', 'healer', 'dps'];

const TANK =
  /Increased Defense|chance to (?:Dodge|Parry) an attack|chance to Block attacks|Block Value/;
const HEALER = /Increases healing done by up to/;
const HAS_STATS =
  /\+\d+ (?:Strength|Agility|Intellect|Stamina|Spirit)|Equip:|Chance on hit:|Attack Power/;

/** Texte lisible d'une infobulle : sans commentaires ni balises. */
function tooltipText(html) {
  return (html || '')
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/g, ' ');
}

/**
 * @param {string} html infobulle Wowhead
 * @param {{ itemClass?: number | null }} [item] classe Blizzard (2 : arme)
 * @returns {'tank' | 'healer' | 'dps' | null}
 */
function roleOf(html, { itemClass = null } = {}) {
  const text = tooltipText(html);
  if (TANK.test(text)) return 'tank';
  if (HEALER.test(text)) return 'healer';
  if (HAS_STATS.test(text) || itemClass === 2) return 'dps';
  return null;
}

module.exports = { ITEM_ROLES, roleOf, tooltipText };
