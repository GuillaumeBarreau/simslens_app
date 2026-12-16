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

const MIN_QUALITY = QUALITY_BY_TYPE.UNCOMMON;

/** Icône « ? » du jeu, pour un objet dont Wowhead ne donne pas l'icône (comme le butin de raid). */
const FALLBACK_ICON = 'inv_misc_questionmark';

/**
 * Ligne de la recherche d'objets Blizzard → objet candidat, ou null s'il n'a
 * pas sa place dans une wishlist : non équipable, emplacement sans intérêt
 * (chemise, tabard), qualité inférieure à « inhabituel », objet interne.
 */
function toCandidate(row) {
  const name = row.name?.en_US;
  const quality = QUALITY_BY_TYPE[row.quality?.type];
  const inventoryType = INVENTORY_TYPE_BY_NAME[row.inventory_type?.type];
  if (!name || !row.is_equippable || inventoryType == null) return null;
  if (quality == null || quality < MIN_QUALITY) return null;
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
 */
function buildGear({ rows, craftedBy, tooltips, raidItemIds, maxItemLevel = Infinity }) {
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
  items.sort((a, b) => a.blizzardId - b.blizzardId);
  const bySource = Object.fromEntries(
    GEAR_SOURCES.map((source) => [source, items.filter((i) => i.source === source).length]),
  );
  return { items, unknownOnWowhead, nameMismatches, missingIcons, bySource, aboveContent };
}

module.exports = {
  GEAR_SOURCES,
  INVENTORY_TYPE_BY_NAME,
  QUALITY_BY_TYPE,
  buildGear,
  sourceOf,
  toCandidate,
};
