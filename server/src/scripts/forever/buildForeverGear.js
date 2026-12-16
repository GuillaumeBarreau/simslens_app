#!/usr/bin/env node
/**
 * Construit l'équipement WoW Forever hors raid (artisanat, JcJ, autres
 * sources), pour la wishlist.
 *
 *   cd server
 *   node src/scripts/forever/buildForeverGear.js
 *
 * Nécessite BNET_ID/BNET_SECRET (server/.env). Sources :
 *   - API Blizzard, namespace static-forever-eu : recherche d'objets (armes et
 *     armures) et recettes de métier (objets fabriqués) ;
 *   - infobulles Wowhead Forever : icône, classes autorisées, rang JcJ requis.
 *
 * Sorties (générées, à relire et commiter) :
 *   src/scripts/data/forever/gear.jsonl              un objet par ligne
 *   src/scripts/data/forever/gear-verification.json  synthèse des contrôles
 *   src/scripts/data/forever/raid-roles.json         rôle (tank, healer, dps) du butin de raid
 *
 * Le butin de raid (items.json) n'est pas touché : l'API Blizzard ne le sert
 * pas, il reste produit par buildForeverData.js. Règles : lib/gearSources.js.
 */

const fs = require('fs');
const path = require('path');

const { buildGear } = require('./lib/gearSources');
const { fetchTooltip, mapLimit } = require('./lib/wowheadTooltip');

const DATA_DIR = path.join(__dirname, '../data/forever');
const API = 'https://eu.api.blizzard.com';
const NAMESPACE = 'static-forever-eu';
/** Armes (2) et armures (4). */
const ITEM_CLASSES = [2, 4];
const PAGE_SIZE = 1000;

async function withRetry(task, attempts = 4) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

async function createBlizzardClient() {
  require('dotenv').config({ path: path.join(__dirname, '../../../.env'), quiet: true });
  const config = require('../../shared/config');
  const { ensureToken } = require('../../integrations/blizzard/blizzardToken');
  const { token } = await ensureToken(config.bnet.id, config.bnet.secret, 'eu');
  return (pathAndQuery) =>
    withRetry(async () => {
      const separator = pathAndQuery.includes('?') ? '&' : '?';
      const res = await fetch(`${API}${pathAndQuery}${separator}locale=en_US`, {
        headers: { Authorization: `Bearer ${token}`, 'Battlenet-Namespace': NAMESPACE },
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`API Blizzard ${pathAndQuery} : HTTP ${res.status}`);
      return res.json();
    });
}

/** Toutes les armes et armures : la recherche plafonne à 1000 résultats, on avance par id. */
async function fetchItemRows(get) {
  const rows = [];
  for (const itemClass of ITEM_CLASSES) {
    let lastId = 0;
    for (;;) {
      const page = await get(
        `/data/wow/search/item?item_class.id=${itemClass}&id=[${lastId + 1},]&orderby=id&_pageSize=${PAGE_SIZE}`,
      );
      const results = (page?.results ?? []).map((result) => result.data);
      rows.push(...results);
      if (results.length < PAGE_SIZE) break;
      lastId = results.at(-1).id;
    }
  }
  return rows;
}

/** Objets fabriqués : id d'objet → nom du métier, d'après les recettes. */
async function fetchCraftedItems(get) {
  const craftedBy = new Map();
  const index = await get('/data/wow/profession/index');
  for (const profession of index?.professions ?? []) {
    const detail = await get(`/data/wow/profession/${profession.id}`);
    const recipes = [];
    for (const tier of detail?.skill_tiers ?? []) {
      const skillTier = await get(`/data/wow/profession/${profession.id}/skill-tier/${tier.id}`);
      for (const category of skillTier?.categories ?? []) recipes.push(...category.recipes);
    }
    const details = await mapLimit(recipes, 8, (recipe) => get(`/data/wow/recipe/${recipe.id}`));
    for (const recipe of details) {
      for (const key of ['crafted_item', 'alliance_crafted_item', 'horde_crafted_item']) {
        const id = recipe?.[key]?.id;
        if (id && !craftedBy.has(id)) craftedBy.set(id, profession.name);
      }
    }
    console.log(`✓ ${profession.name} : ${recipes.length} recettes`);
  }
  return craftedBy;
}

async function main() {
  const startedAt = new Date().toISOString();
  const raidItems = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'items.json'), 'utf8'));
  const raidItemIds = new Set(raidItems.map((item) => item.blizzardId));
  const maxItemLevel = Math.max(...raidItems.map((item) => item.itemLevel ?? 0));

  const get = await createBlizzardClient();
  const rows = await fetchItemRows(get);
  console.log(`API Blizzard : ${rows.length} armes et armures`);
  const craftedBy = await fetchCraftedItems(get);
  console.log(`  ${craftedBy.size} objets fabriqués (toutes catégories)`);

  // Premier passage sans infobulle : seuls les candidats retenus sont demandés à Wowhead.
  const candidates = buildGear({
    rows,
    craftedBy,
    tooltips: new Map(),
    raidItemIds,
    maxItemLevel,
  });
  const ids = candidates.unknownOnWowhead;
  console.log(`Infobulles Wowhead : ${ids.length} ids…`);
  const tooltipList = await mapLimit(ids, 8, (id) => withRetry(() => fetchTooltip(id)));
  const tooltips = new Map(tooltipList.filter(Boolean).map((tooltip) => [tooltip.id, tooltip]));

  const gear = buildGear({ rows, craftedBy, tooltips, raidItemIds, maxItemLevel });

  // Rôle du butin de raid : même règle, lue sur l'infobulle de chaque objet déjà publié.
  const raidTooltips = await mapLimit(raidItems, 8, (item) =>
    withRetry(() => fetchTooltip(item.blizzardId)),
  );
  const raidRoles = Object.fromEntries(
    raidItems.map((item, index) => [item.blizzardId, raidTooltips[index]?.role ?? null]),
  );
  const countRoles = (roles) =>
    Object.fromEntries(
      ['tank', 'healer', 'dps', null].map((role) => [
        role ?? 'none',
        roles.filter((value) => value === role).length,
      ]),
    );
  const summary = {
    generatedAt: startedAt,
    gameVersion: 'forever',
    namespace: NAMESPACE,
    blizzardItems: rows.length,
    maxItemLevel,
    aboveMaxItemLevel: gear.aboveContent,
    candidates: ids.length,
    items: gear.items.length,
    bySource: gear.bySource,
    byRole: countRoles(gear.items.map((item) => item.role)),
    raidByRole: countRoles(Object.values(raidRoles)),
    unknownOnWowhead: gear.unknownOnWowhead,
    nameMismatches: gear.nameMismatches,
    missingIcons: gear.missingIcons,
  };

  fs.writeFileSync(
    path.join(DATA_DIR, 'gear.jsonl'),
    `${gear.items.map((item) => JSON.stringify(item)).join('\n')}\n`,
  );
  fs.writeFileSync(
    path.join(DATA_DIR, 'raid-roles.json'),
    `${JSON.stringify(raidRoles, null, 2)}\n`,
  );
  let text = `${JSON.stringify(summary, null, 2)}\n`;
  try {
    const prettier = require('prettier');
    const file = path.join(DATA_DIR, 'gear-verification.json');
    text = await prettier.format(text, { ...(await prettier.resolveConfig(file)), filepath: file });
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  fs.writeFileSync(path.join(DATA_DIR, 'gear-verification.json'), text);

  console.log(
    JSON.stringify(
      {
        items: summary.items,
        bySource: summary.bySource,
        byRole: summary.byRole,
        raidByRole: summary.raidByRole,
      },
      null,
      2,
    ),
  );
  console.log(
    `${gear.unknownOnWowhead.length} inconnus de Wowhead Forever, ${gear.nameMismatches.length} noms divergents`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
