/**
 * Ensembles Tier 1 de WoW Forever : de quel jeton de set chaque pièce provient,
 * et à quelle spécialisation elle est destinée (SIMS-161).
 *
 * Un jeton (« Corrupted Helm of the Warden ») s'échange par quête contre la pièce
 * de l'emplacement, dans l'ensemble choisi de sa classe. La base Wowhead Forever
 * ne publie pas la quête : le lien est établi ainsi, sans rien deviner :
 *   - les pièces et leur ensemble viennent des infobulles Wowhead Forever
 *     (« item-set=… », six pièces nommées par leur id) ;
 *   - la classe d'une pièce est celle de son infobulle ; le jeton de cette classe
 *     pour l'emplacement de la pièce est connu (items.json, `tokenSlot`) ;
 *   - la spécialisation de chaque ensemble vient de TIER_SET_CATALOG, où les
 *     sources communautaires concordent.
 * Toute incohérence (ensemble hors catalogue, classe ou emplacement manquant,
 * pièce en double) est une erreur : le script s'arrête au lieu de publier.
 */

/** Sources du catalogue des spécialisations (consultées le 2026-12-18). */
const TIER_SET_SOURCES = [
  'https://www.method.gg/wow-forever/all-wow-forever-tier-one-raid-sets-sources-and-quests',
  'https://classicwowforever.com/tier-sets/',
  'https://wowhandbook.com/news/wow-forever-tier-1-raid-tokens-guide/',
];

/**
 * Ensemble → classe (id Blizzard), spécialisations (noms de specializations.json)
 * et rôle. Une classe sans variante par spé a toutes ses spés.
 */
const TIER_SET_CATALOG = {
  'Battlegear of Glory': { classId: 1, specs: ['Arms', 'Fury'], role: 'dps' },
  'Battleplate of Glory': { classId: 1, specs: ['Protection'], role: 'tank' },
  'Justice Armor': { classId: 2, specs: ['Holy'], role: 'healer' },
  'Justice Battleplate': { classId: 2, specs: ['Protection'], role: 'tank' },
  'Justice Battlegear': { classId: 2, specs: ['Retribution'], role: 'dps' },
  'Wildstalker Armor': {
    classId: 3,
    specs: ['Beast Mastery', 'Marksmanship', 'Survival'],
    role: 'dps',
  },
  'Grimstitch Armor': { classId: 4, specs: ['Assassination', 'Combat', 'Subtlety'], role: 'dps' },
  'Vestments of Conviction': { classId: 5, specs: ['Holy', 'Discipline'], role: 'healer' },
  'Raiments of Conviction': { classId: 5, specs: ['Shadow Magic'], role: 'dps' },
  'The Spiritcaller': { classId: 7, specs: ['Restoration'], role: 'healer' },
  "The Spiritcaller's Rage": { classId: 7, specs: ['Enhancement'], role: 'dps' },
  "The Spiritcaller's Storm": { classId: 7, specs: ['Elemental Combat'], role: 'dps' },
  'Manaflare Regalia': { classId: 8, specs: ['Arcane', 'Fire', 'Frost'], role: 'dps' },
  'Demonheart Raiment': {
    classId: 9,
    specs: ['Affliction', 'Demonology', 'Destruction'],
    role: 'dps',
  },
  'Grovekeeper Eclipse': { classId: 11, specs: ['Balance'], role: 'dps' },
  'Grovekeeper Ferocity': { classId: 11, specs: ['Feral Combat'], role: 'dps' },
  'Grovekeeper Rage': { classId: 11, specs: ['Feral Combat'], role: 'tank' },
  'Grovekeeper Raiment': { classId: 11, specs: ['Restoration'], role: 'healer' },
};

/** InventoryType Blizzard → emplacement de jeton (robe et plastron : chest). */
const INVENTORY_TYPE_TO_TOKEN_SLOT = {
  1: 'head',
  3: 'shoulders',
  5: 'chest',
  20: 'chest',
  10: 'hands',
  7: 'legs',
  8: 'feet',
};

const TOKEN_SLOTS = ['head', 'shoulders', 'chest', 'hands', 'legs', 'feet'];

/** Groupe d'un jeton (warden, sentinel, harbinger) tiré de son nom. */
function tokenGroupOf(name) {
  const m = String(name).match(/ of the (\w+)$/);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Candidats à examiner : pièces d'une seule classe, de niveau ≥ 70, d'un
 * emplacement de jeton (les pièces Tier 1 sont de niveau 70 ou 72).
 * @param {Array<{blizzardId: number, itemLevel?: number, inventoryType?: number, allowableClasses?: number[]}>} gear
 */
function tierPieceCandidates(gear) {
  return gear
    .filter(
      (item) =>
        (item.allowableClasses ?? []).length === 1 &&
        (item.itemLevel ?? 0) >= 70 &&
        INVENTORY_TYPE_TO_TOKEN_SLOT[item.inventoryType] != null,
    )
    .map((item) => item.blizzardId);
}

/**
 * Assemble les ensembles à partir des infobulles des pièces.
 *
 * @param {{
 *   tokens: Array<{blizzardId: number, name: string, tokenSlot: string, allowableClasses: number[]}>,
 *   tooltips: Array<{id: number, name: string, inventoryType: number|null, classes: number[], itemSet: {id: number, name: string, pieceIds: number[]} | null}>,
 *   catalog?: typeof TIER_SET_CATALOG,
 * }} input
 * @returns {{ sets: Array<object>, errors: string[] }}
 */
function buildTierSets({ tokens, tooltips, catalog = TIER_SET_CATALOG }) {
  const errors = [];
  const tooltipById = new Map(tooltips.filter(Boolean).map((t) => [t.id, t]));
  const setsById = new Map();

  for (const tooltip of tooltipById.values()) {
    if (!tooltip.itemSet) continue;
    const { id, name } = tooltip.itemSet;
    if (!catalog[name]) continue; // ensemble de donjon ou d'artisanat : hors sujet
    if (!setsById.has(id)) setsById.set(id, { id, name, pieceIds: new Set() });
    tooltip.itemSet.pieceIds.forEach((pieceId) => setsById.get(id).pieceIds.add(pieceId));
  }

  const tokenFor = (classId, slot) =>
    tokens.find((t) => t.tokenSlot === slot && t.allowableClasses.includes(classId));

  const sets = [];
  for (const [name, entry] of Object.entries(catalog)) {
    const found = [...setsById.values()].filter((s) => s.name === name);
    if (found.length !== 1) {
      errors.push(`${name} : ${found.length} ensemble(s) Wowhead trouvé(s), 1 attendu`);
      continue;
    }
    const [set] = found;
    const pieces = {};
    for (const pieceId of set.pieceIds) {
      const tooltip = tooltipById.get(pieceId);
      if (!tooltip) {
        errors.push(`${name} : infobulle manquante pour la pièce ${pieceId}`);
        continue;
      }
      const slot = INVENTORY_TYPE_TO_TOKEN_SLOT[tooltip.inventoryType];
      if (!slot) {
        errors.push(`${name} : ${tooltip.name} (${pieceId}) n'a pas d'emplacement de jeton`);
        continue;
      }
      if (tooltip.classes.length !== 1 || tooltip.classes[0] !== entry.classId) {
        errors.push(
          `${name} : ${tooltip.name} (${pieceId}) n'est pas réservé à la classe ${entry.classId}`,
        );
        continue;
      }
      if (pieces[slot]) {
        errors.push(`${name} : deux pièces pour l'emplacement ${slot}`);
        continue;
      }
      const token = tokenFor(entry.classId, slot);
      if (!token) {
        errors.push(`${name} : aucun jeton ${slot} pour la classe ${entry.classId}`);
        continue;
      }
      pieces[slot] = { blizzardId: pieceId, name: tooltip.name, tokenId: token.blizzardId };
    }
    const missing = TOKEN_SLOTS.filter((slot) => !pieces[slot]);
    if (missing.length > 0) {
      errors.push(`${name} : emplacement(s) sans pièce : ${missing.join(', ')}`);
      continue;
    }
    sets.push({
      itemSetId: set.id,
      name,
      classId: entry.classId,
      specs: entry.specs,
      role: entry.role,
      tokenGroup: tokenGroupOf(tokenFor(entry.classId, 'head').name),
      pieces: Object.fromEntries(TOKEN_SLOTS.map((slot) => [slot, pieces[slot]])),
    });
  }

  sets.sort((a, b) => a.classId - b.classId || a.name.localeCompare(b.name));
  return { sets, errors };
}

module.exports = {
  TIER_SET_CATALOG,
  TIER_SET_SOURCES,
  TOKEN_SLOTS,
  buildTierSets,
  tierPieceCandidates,
  tokenGroupOf,
};
