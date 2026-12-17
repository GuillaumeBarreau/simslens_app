/**
 * Équipement WoW Forever hors raid : sélection et source de chaque objet.
 *
 * Logique pure (testée), utilisée par buildForeverGear.js. La liste des objets
 * vient de l'API Blizzard (recherche d'objets, namespace static-forever-<région>) ;
 * la source est prouvée ainsi :
 *
 * - `craft` : l'objet est le produit d'une recette de métier de l'API Blizzard ;
 * - `pvp`   : son infobulle Wowhead Forever exige un rang JcJ ;
 * - `other` : aucune de ces preuves (donjon, quête, réputation, vendeur…).
 *
 * Limite connue : le namespace Forever de l'API porte aussi des objets du jeu
 * d'origine que Forever ne donne pas (anciens raids, anciens ensembles JcJ), et
 * rien dans l'API ne les distingue. Seul garde-fou : un objet d'un niveau
 * supérieur à tout le butin de raid vérifié est écarté (contenu pas encore
 * sorti). La catégorie `other` reste donc une liste brute, non vérifiée. Le
 * « Dropped by » de Wowhead Forever ne sert pas de preuve ici : il ne couvre
 * pas les donjons et cite surtout des boss d'anciens raids.
 *
 * L'API ne liste pas tout : comme le butin de raid au début, une partie de
 * l'équipement (butin de Dire Maul, sceaux d'Eldre'Thalas…) répond 404. Ces
 * objets sont repris des infobulles Wowhead Forever (`fromTooltip`), avec les
 * mêmes filtres, et marqués `listedBy: 'wowhead'`.
 *
 * Le butin de raid (`raid`) reste produit par buildForeverData.js.
 */

const GEAR_SOURCES = ['raid', 'craft', 'pvp', 'other'];

const QUALITY_BY_TYPE = {
  POOR: 0,
  COMMON: 1,
  UNCOMMON: 2,
  RARE: 3,
  EPIC: 4,
  LEGENDARY: 5,
  ARTIFACT: 6,
};

/** `inventory_type.type` de l'API Blizzard → Enum.InventoryType. */
const INVENTORY_TYPE_BY_NAME = {
  HEAD: 1,
  NECK: 2,
  SHOULDER: 3,
  CHEST: 5,
  WAIST: 6,
  LEGS: 7,
  FEET: 8,
  WRIST: 9,
  HAND: 10,
  FINGER: 11,
  TRINKET: 12,
  WEAPON: 13,
  SHIELD: 14,
  RANGED: 15,
  CLOAK: 16,
  TWOHWEAPON: 17,
  ROBE: 20,
  WEAPONMAINHAND: 21,
  WEAPONOFFHAND: 22,
  HOLDABLE: 23,
  THROWN: 25,
  RANGEDRIGHT: 26,
  RELIC: 28,
};

/** Objets de test ou retirés, reconnaissables à leur nom dans les données du jeu. */
const INTERNAL_NAME =
  /\b(TEST|DNT|DEP|OLD|UNUSED|DEPRECATED|PH)\b|^Monster - |\(old\d*\)|^Deprecated |^Template Item$/;

/**
 * Qualité minimale : « rare » (bleu). Les objets communs et inhabituels (verts)
 * encombraient la liste sans servir une wishlist de raid (SIMS-145).
 */
const MIN_QUALITY = QUALITY_BY_TYPE.RARE;

/**
 * Niveau d'objet minimal : en dessous, l'objet ne sert plus un personnage de
 * niveau maximum (SIMS-145). Écarte aussi les objets fantaisie de niveau 1.
 */
const MIN_ITEM_LEVEL = 55;

/** Emplacements de wishlist (chemise et tabard exclus). */
const WISHLIST_INVENTORY_TYPES = new Set(Object.values(INVENTORY_TYPE_BY_NAME));

/**
 * Recettes, plans et livres : leur infobulle reprend celle de l'objet produit,
 * emplacement compris ; ils ne s'équipent pas.
 */
const NOT_EQUIPMENT_NAME =
  /^(Schematic|Plans|Pattern|Formula|Recipe|Design|Manual|Book|Codex|Tome|Grimoire|Libram|Guide|Handbook):/;

/** Icône « ? » du jeu, pour un objet dont Wowhead ne donne pas l'icône (comme le butin de raid). */
const FALLBACK_ICON = 'inv_misc_questionmark';

/**
 * Ligne de la recherche d'objets Blizzard → objet candidat, ou null s'il n'a
 * pas sa place dans une wishlist : non équipable, emplacement sans intérêt
 * (chemise, tabard), qualité inférieure à « rare », niveau d'objet inférieur
 * à 55, objet interne.
 */
function toCandidate(row) {
  const name = row.name?.en_US;
  const quality = QUALITY_BY_TYPE[row.quality?.type];
  const inventoryType = INVENTORY_TYPE_BY_NAME[row.inventory_type?.type];
  if (!name || !row.is_equippable || inventoryType == null) return null;
  if (quality == null || quality < MIN_QUALITY) return null;
  if ((row.level ?? 0) < MIN_ITEM_LEVEL) return null;
  if (INTERNAL_NAME.test(name)) return null;
  return {
    blizzardId: row.id,
    name,
    quality,
    itemLevel: row.level ?? 0,
    requiredLevel: row.required_level || null,
    inventoryType,
    itemClass: row.item_class?.id ?? null,
    itemSubClass: row.item_subclass?.id ?? null,
  };
}

/**
 * Infobulle Wowhead Forever d'un objet que l'API ne liste pas → objet candidat,
 * ou null, avec les mêmes règles que `toCandidate`.
 */
function fromTooltip(tooltip) {
  const { name, quality, inventoryType } = tooltip;
  if (!name || !WISHLIST_INVENTORY_TYPES.has(inventoryType)) return null;
  if (quality == null || quality < MIN_QUALITY) return null;
  if (INTERNAL_NAME.test(name) || NOT_EQUIPMENT_NAME.test(name)) return null;
  if ((tooltip.itemLevel ?? 0) < MIN_ITEM_LEVEL) return null;
  return {
    blizzardId: tooltip.id,
    name,
    quality,
    itemLevel: tooltip.itemLevel ?? 0,
    requiredLevel: tooltip.requiredLevel || null,
    inventoryType,
    itemClass: tooltip.itemClass ?? null,
    itemSubClass: tooltip.itemSubClass ?? null,
  };
}

/**
 * Source d'un objet. Une recette prime sur le rang JcJ.
 * @param {{ crafted: boolean, tooltip: { requiredRank?: number | null } }} evidence
 */
function sourceOf({ crafted, tooltip }) {
  if (crafted) return 'craft';
  if (tooltip.requiredRank) return 'pvp';
  return 'other';
}

/**
 * Assemble l'équipement hors raid.
 * @param {object} input
 * @param {object[]} input.rows lignes de la recherche d'objets Blizzard
 * @param {Map<number, string>} input.craftedBy id d'objet → métier qui le fabrique
 * @param {Map<number, object>} input.tooltips id → infobulle Wowhead Forever lue
 * @param {Set<number>} input.raidItemIds ids du butin de raid (déjà publiés)
 * @param {number} [input.maxItemLevel] niveau d'objet le plus haut du butin de
 *   raid vérifié ; au-delà, l'objet est écarté (contenu pas encore sorti)
 * @param {object[]} [input.wowheadOnly] infobulles d'objets que l'API ne liste pas
 */
function buildGear({
  rows,
  craftedBy,
  tooltips,
  raidItemIds,
  maxItemLevel = Infinity,
  wowheadOnly = [],
}) {
  const items = [];
  let aboveContent = 0;
  const unknownOnWowhead = [];
  const nameMismatches = [];
  const missingIcons = [];
  const seen = new Set();
  for (const row of rows) {
    const candidate = toCandidate(row);
    if (!candidate || raidItemIds.has(candidate.blizzardId) || seen.has(candidate.blizzardId)) {
      continue;
    }
    seen.add(candidate.blizzardId);
    if (candidate.itemLevel > maxItemLevel) {
      aboveContent++;
      continue;
    }
    const tooltip = tooltips.get(candidate.blizzardId);
    if (!tooltip) {
      unknownOnWowhead.push(candidate.blizzardId);
      continue;
    }
    if (tooltip.name !== candidate.name) {
      nameMismatches.push({
        blizzardId: candidate.blizzardId,
        blizzard: candidate.name,
        wowhead: tooltip.name,
      });
    }
    if (!tooltip.icon) missingIcons.push(candidate.blizzardId);
    const profession = craftedBy.get(candidate.blizzardId) ?? null;
    const source = sourceOf({ crafted: profession != null, tooltip });
    items.push({
      ...candidate,
      icon: tooltip.icon || FALLBACK_ICON,
      allowableClasses: tooltip.classes ?? [],
      source,
      ...(profession ? { profession } : {}),
      ...(tooltip.requiredRank ? { requiredRank: tooltip.requiredRank } : {}),
      role: tooltip.role ?? null,
    });
  }
  let listedByWowhead = 0;
  for (const tooltip of wowheadOnly) {
    const candidate = fromTooltip(tooltip);
    if (!candidate || raidItemIds.has(candidate.blizzardId) || seen.has(candidate.blizzardId)) {
      continue;
    }
    seen.add(candidate.blizzardId);
    if (candidate.itemLevel > maxItemLevel) {
      aboveContent++;
      continue;
    }
    if (!tooltip.icon) missingIcons.push(candidate.blizzardId);
    const profession = craftedBy.get(candidate.blizzardId) ?? null;
    items.push({
      ...candidate,
      icon: tooltip.icon || FALLBACK_ICON,
      allowableClasses: tooltip.classes ?? [],
      source: sourceOf({ crafted: profession != null, tooltip }),
      ...(profession ? { profession } : {}),
      ...(tooltip.requiredRank ? { requiredRank: tooltip.requiredRank } : {}),
      role: tooltip.role ?? null,
      listedBy: 'wowhead',
    });
    listedByWowhead++;
  }
  items.sort((a, b) => a.blizzardId - b.blizzardId);
  const bySource = Object.fromEntries(
    GEAR_SOURCES.map((source) => [source, items.filter((i) => i.source === source).length]),
  );
  return {
    items,
    unknownOnWowhead,
    nameMismatches,
    missingIcons,
    bySource,
    aboveContent,
    listedByWowhead,
  };
}

module.exports = {
  GEAR_SOURCES,
  INVENTORY_TYPE_BY_NAME,
  QUALITY_BY_TYPE,
  buildGear,
  fromTooltip,
  sourceOf,
  toCandidate,
};
