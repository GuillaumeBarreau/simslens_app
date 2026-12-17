/**
 * Lecture du catalogue WoW Forever (data/forever/catalog.json).
 *
 * Un raid liste ses rencontres dans `bosses`. Le butin que donnent les monstres
 * du raid hors rencontre est porté par une entrée `trash` à part : elle se
 * comporte comme un boss pour le butin (table `bosses`, comme « Bind on Equip »
 * côté Retail) mais n'est pas une rencontre.
 */

/** Slug de l'entrée « trash » d'un raid, celui qu'emploient aussi les sources. */
const TRASH_SLUG = 'trash';
/** Rang d'affichage de l'entrée « trash » : après toutes les rencontres. */
const TRASH_ORDER = 999;

/** Rencontres d'un raid puis, s'il en a une, son entrée « trash ». */
function lootSectionsOf(raid) {
  return raid.trash ? [...raid.bosses, { wowheadNpcNames: [], ...raid.trash }] : raid.bosses;
}

module.exports = { lootSectionsOf, TRASH_SLUG, TRASH_ORDER };
