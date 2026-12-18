/**
 * Infobulles Wowhead de WoW Forever : https://nether.wowhead.com/forever/tooltip/item/<id>
 *
 * Seule source exploitable aujourd'hui pour le butin de raid Forever : l'API
 * Blizzard (namespace static-forever-<région>) ne sert pas les objets de raid,
 * masqués côté client jusqu'à leur premier drop. Voir docs/game-versions/forever.md.
 *
 * L'infobulle donne le nom, la qualité, l'icône, le niveau d'objet, le niveau
 * requis, l'emplacement, la classe/sous-classe Blizzard (commentaire
 * <!--scstartCLASS:SUBCLASS-->), les classes autorisées et, quand la base
 * Wowhead le connaît, le boss qui fait tomber l'objet (« Dropped by »).
 */

const { roleOf } = require('./itemRole');

const TOOLTIP_URL = 'https://nether.wowhead.com/forever/tooltip/item/';

/** Emplacement affiché par Wowhead → InventoryType Blizzard. */
const SLOT_TO_INVENTORY_TYPE = {
  Head: 1,
  Neck: 2,
  Shoulder: 3,
  Shirt: 4,
  Chest: 5,
  Waist: 6,
  Legs: 7,
  Feet: 8,
  Wrist: 9,
  Hands: 10,
  Finger: 11,
  Trinket: 12,
  'One-Hand': 13,
  Ranged: 15,
  Back: 16,
  'Two-Hand': 17,
  Tabard: 19,
  'Main Hand': 21,
  'Off Hand': 22,
  'Held In Off-hand': 23,
  Thrown: 25,
  Relic: 28,
};

/** Sous-classes d'armes à distance « à droite » (fusil, arbalète, baguette). */
const RANGED_RIGHT_SUBCLASSES = new Set([3, 18, 19]);

const QUALITY_NAMES = ['POOR', 'COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY', 'ARTIFACT'];

function decodeHtml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&rsquo;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

/**
 * Lit une réponse d'infobulle (JSON Wowhead) sans exécuter de code de la page.
 * @param {number} id id Blizzard de l'objet
 * @param {{name: string, quality: number, icon: string, tooltip: string}} data
 */
function parseTooltip(id, data) {
  const html = data.tooltip || '';
  const ilvl = html.match(/Item Level <!--ilvl-->(\d+)/);
  // Wowhead intercale parfois un commentaire : « Requires Level <!--rlvl-->60 ».
  const required = html.match(/Requires Level (?:<!--rlvl-->)?(\d+)/);
  // Objet JcJ : « Requires Grand Marshal / High Warlord (Rank 14) ».
  const rank = html.match(/Requires [^<]*\(Rank (\d+)\)/);
  const slotCell = html.match(
    /<table width="100%"><tr><td>([^<]+)<\/td><th><!--scstart(-?\d+):(-?\d+)-->/,
  );
  const slotOnly = slotCell ? null : html.match(/<table width="100%"><tr><td>([^<]+)<\/td>/);
  const slotName = slotCell ? decodeHtml(slotCell[1]) : slotOnly ? decodeHtml(slotOnly[1]) : null;
  const itemClass = slotCell ? Number(slotCell[2]) : null;
  const itemSubClass = slotCell ? Number(slotCell[3]) : null;

  let inventoryType = slotName ? (SLOT_TO_INVENTORY_TYPE[slotName] ?? null) : null;
  // Wowhead affiche « Off Hand » pour un bouclier : la sous-classe 6 (armure) le distingue.
  if (slotName === 'Off Hand' && itemClass === 4 && itemSubClass === 6) inventoryType = 14;
  // « Ranged » couvre l'arc (15) et le fusil, l'arbalète, la baguette (26).
  if (slotName === 'Ranged' && itemClass === 2 && RANGED_RIGHT_SUBCLASSES.has(itemSubClass)) {
    inventoryType = 26;
  }
  // Wowhead affiche « Chest » pour une robe (20) comme pour un plastron (5) :
  // le front et la wishlist traitent 5 et 20 ensemble, 5 est retenu.

  const classes = [...html.matchAll(/<a href="\/forever\/class=(\d+)\/[^"]*" class="c\d+">/g)].map(
    (m) => Number(m[1]),
  );
  const droppedBy = html.match(/whtt-droppedby">Dropped by: ([^<]+)</);
  // Ensemble d'objets : « <a href="/forever/item-set=2103/…">Battleplate of Glory</a> (0/6) »,
  // suivi de ses pièces (« <!--si280910--> » ou « <!--si280909:273950--> »).
  const itemSet = html.match(/<a href="\/forever\/item-set=(\d+)\/[^"]*"[^>]*>([^<]+)<\/a>/);
  const dropChance = html.match(/whtt-dropchance">Drop Chance: ([\d.]+)%/);

  return {
    id,
    name: decodeHtml(data.name),
    quality: data.quality,
    qualityName: QUALITY_NAMES[data.quality] ?? null,
    icon: data.icon,
    itemLevel: ilvl ? Number(ilvl[1]) : null,
    requiredLevel: required ? Number(required[1]) : null,
    requiredRank: rank ? Number(rank[1]) : null,
    slotName,
    inventoryType,
    itemClass,
    itemSubClass,
    classes,
    droppedBy: droppedBy ? decodeHtml(droppedBy[1]) : null,
    dropChance: dropChance ? Number(dropChance[1]) : null,
    startsQuest: html.includes('This Item Begins a Quest'),
    itemSet: itemSet
      ? {
          id: Number(itemSet[1]),
          name: decodeHtml(itemSet[2]),
          pieceIds: [...html.matchAll(/<!--si(\d+)(?::\d+)?-->/g)].map((m) => Number(m[1])),
        }
      : null,
    // Rôle visé par l'objet (tank, healer, dps), d'après ses statistiques.
    role: roleOf(html, { itemClass }),
  };
}

/**
 * @returns {Promise<ReturnType<typeof parseTooltip> | null>} null si Wowhead ne connaît pas l'id
 */
async function fetchTooltip(id, { fetchImpl = fetch } = {}) {
  const res = await fetchImpl(`${TOOLTIP_URL}${id}`, {
    headers: { 'User-Agent': 'SimsLens data verification (WoW Forever)' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Wowhead tooltip ${id}: HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !data.name) return null;
  return parseTooltip(id, data);
}

/** Exécute `task` sur chaque élément avec au plus `limit` appels simultanés. */
async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

module.exports = { parseTooltip, fetchTooltip, mapLimit, SLOT_TO_INVENTORY_TYPE, TOOLTIP_URL };
