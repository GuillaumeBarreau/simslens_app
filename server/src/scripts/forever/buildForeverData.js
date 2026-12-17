#!/usr/bin/env node
/**
 * Construit et vérifie les données de raid WoW Forever.
 *
 *   cd server
 *   node src/scripts/forever/buildForeverData.js [--check-icons] [--blizzard]
 *
 * Entrée : src/scripts/data/forever/catalog.json (raids, boss, sources).
 * Sorties (générées, à relire et commiter) :
 *   src/scripts/data/forever/items.json     objets retenus
 *   src/scripts/data/forever/drops.json     boss → objets, avec le niveau de preuve
 *   src/scripts/data/forever/pending.json   écartés faute de preuve suffisante
 *   src/scripts/data/forever/verification.json  synthèse des contrôles
 *   docs/game-versions/forever-data-report.md   rapport lisible
 *
 * --check-icons : contrôle chaque icône sur le CDN Blizzard et sur zamimg.
 * --blizzard    : interroge l'API officielle (static-forever-eu) pour chaque
 *                 objet retenu ; nécessite BNET_ID/BNET_SECRET (server/.env).
 *
 * Procédure complète : docs/game-versions/forever-new-raid.md.
 */

const fs = require('fs');
const path = require('path');

const { lootSectionsOf } = require('./lib/catalog');
const { fetchSource } = require('./lib/communitySources');
const { reconcile } = require('./lib/reconcile');
const { fetchTooltip, mapLimit } = require('./lib/wowheadTooltip');
const { renderReport } = require('./lib/report');

const DATA_DIR = path.join(__dirname, '../data/forever');
const REPORT_PATH = path.join(__dirname, '../../../../docs/game-versions/forever-data-report.md');

const args = new Set(process.argv.slice(2));

/**
 * Écrit un fichier généré dans le format Prettier du dépôt, pour que
 * 'npm run format' reste vert après une régénération. Sans Prettier
 * (dépendance de développement à la racine), le texte brut est écrit.
 */
async function writeFormatted(filePath, text) {
  let output = text;
  try {
    const prettier = require('prettier');
    const options = (await prettier.resolveConfig(filePath)) ?? {};
    output = await prettier.format(text, { ...options, filepath: filePath });
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  fs.writeFileSync(filePath, output);
}

function writeJson(file, data) {
  return writeFormatted(path.join(DATA_DIR, file), `${JSON.stringify(data, null, 2)}\n`);
}

async function checkIcon(icon) {
  const urls = {
    blizzard: `https://render.worldofwarcraft.com/us/icons/56/${icon}.jpg`,
    zamimg: `https://wow.zamimg.com/images/wow/icons/large/${icon}.jpg`,
  };
  const result = {};
  for (const [cdn, url] of Object.entries(urls)) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      result[cdn] = res.status;
    } catch (error) {
      result[cdn] = `error: ${error.message}`;
    }
  }
  return result;
}

async function checkBlizzard(items) {
  require('dotenv').config({ path: path.join(__dirname, '../../../.env'), quiet: true });
  const config = require('../../shared/config');
  const { ensureToken } = require('../../integrations/blizzard/blizzardToken');
  const { token } = await ensureToken(config.bnet.id, config.bnet.secret, 'eu');
  return mapLimit(items, 4, async (item) => {
    const res = await fetch(
      `https://eu.api.blizzard.com/data/wow/item/${item.blizzardId}?locale=en_US`,
      { headers: { Authorization: `Bearer ${token}`, 'Battlenet-Namespace': 'static-forever-eu' } },
    );
    if (res.status !== 200) return { blizzardId: item.blizzardId, status: res.status };
    const data = await res.json();
    const mismatches = [];
    if (data.name !== item.name) mismatches.push(`name: ${data.name}`);
    if (data.level !== item.itemLevel) mismatches.push(`level: ${data.level}`);
    if (data.item_class?.id !== item.itemClass && item.itemClass != null) {
      mismatches.push(`item_class: ${data.item_class?.id}`);
    }
    return { blizzardId: item.blizzardId, status: 200, mismatches };
  });
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'catalog.json'), 'utf8'));
  const startedAt = new Date().toISOString();

  // 1. Sources communautaires (contrôle croisé)
  const community = {};
  const sourceStatus = [];
  for (const raid of catalog.raids) {
    community[raid.slug] = {};
    for (const [name, url] of Object.entries(raid.sources || {})) {
      try {
        const bosses = await fetchSource(name, url);
        community[raid.slug][name] = bosses;
        const count = bosses.reduce((n, b) => n + b.items.length, 0);
        sourceStatus.push({
          raid: raid.slug,
          source: name,
          url,
          bosses: bosses.length,
          items: count,
        });
        console.log(`✓ ${raid.slug} / ${name} : ${bosses.length} boss, ${count} objets`);
      } catch (error) {
        sourceStatus.push({ raid: raid.slug, source: name, url, error: error.message });
        console.warn(`✗ ${raid.slug} / ${name} : ${error.message}`);
      }
    }
  }

  // 2. Ids à vérifier : plages balayées + ids cités par les sources
  const ids = new Set(catalog.extraItemIds?.ids ?? []);
  for (const range of catalog.wowheadScanRanges) {
    for (let id = range.from; id <= range.to; id++) ids.add(id);
  }
  for (const sources of Object.values(community)) {
    for (const bosses of Object.values(sources)) {
      for (const b of bosses) for (const it of b.items) if (it.id) ids.add(it.id);
    }
  }

  // 3. Infobulles Wowhead Forever
  console.log(`Infobulles Wowhead : ${ids.size} ids…`);
  const tooltipErrors = [];
  const tooltipList = await mapLimit([...ids], 8, async (id) => {
    try {
      return await fetchTooltip(id);
    } catch (error) {
      tooltipErrors.push({ id, error: error.message });
      return null;
    }
  });
  const tooltips = new Map(tooltipList.filter(Boolean).map((t) => [t.id, t]));
  console.log(
    `  ${tooltips.size} objets connus de Wowhead Forever, ${tooltipErrors.length} erreurs`,
  );
  if (tooltipErrors.length > 0) {
    throw new Error(
      `Infobulles en erreur (${tooltipErrors.length}) : relancer plus tard, rien n'est écrit.`,
    );
  }

  // 4. Réconciliation
  const result = reconcile({ catalog, tooltips, community });

  // 5. Contrôles optionnels
  const iconChecks = {};
  if (args.has('--check-icons')) {
    const icons = [...new Set(result.items.map((i) => i.icon))];
    const checks = await mapLimit(icons, 8, checkIcon);
    icons.forEach((icon, i) => {
      iconChecks[icon] = checks[i];
    });
  }
  let blizzardChecks = null;
  if (args.has('--blizzard')) blizzardChecks = await checkBlizzard(result.items);

  // 6. Écriture
  const raidsBySlug = new Map(catalog.raids.map((r) => [r.slug, r]));
  const sortedDrops = [...result.drops].sort((a, b) => {
    const ra = raidsBySlug.get(a.raid);
    const rb = raidsBySlug.get(b.raid);
    if (ra.sortOrder !== rb.sortOrder) return ra.sortOrder - rb.sortOrder;
    const ba = lootSectionsOf(ra).findIndex((x) => x.slug === a.boss);
    const bb = lootSectionsOf(rb).findIndex((x) => x.slug === b.boss);
    return ba - bb || a.blizzardItemId - b.blizzardItemId;
  });
  const items = result.items
    .map((item) => ({
      ...item,
      verification: {
        wowhead: 'tooltip',
        ...(iconChecks[item.icon] ? { icon: iconChecks[item.icon] } : {}),
      },
    }))
    .sort((a, b) => a.blizzardId - b.blizzardId);

  const summary = {
    generatedAt: startedAt,
    gameVersion: catalog.gameVersion,
    sources: sourceStatus,
    scannedIds: ids.size,
    knownOnWowhead: tooltips.size,
    counts: {
      raids: catalog.raids.length,
      bosses: catalog.raids.reduce((n, r) => n + r.bosses.length, 0),
      items: items.length,
      drops: sortedDrops.length,
      dropsByConfidence: {
        wowhead: sortedDrops.filter((d) => d.confidence === 'wowhead').length,
        community: sortedDrops.filter((d) => d.confidence === 'community').length,
        unconfirmed: sortedDrops.filter((d) => d.confidence === 'unconfirmed').length,
      },
      pending: result.pending.length,
      conflicts: result.conflicts.length,
      nameMismatches: result.nameMismatches.length,
    },
    conflicts: result.conflicts,
    nameMismatches: result.nameMismatches,
    unknownCommunityBosses: result.unknownCommunityBosses,
    ...(blizzardChecks ? { blizzardApi: blizzardChecks } : {}),
    iconsChecked: Object.keys(iconChecks).length,
  };

  await writeJson('items.json', items);
  await writeJson('drops.json', sortedDrops);
  await writeJson('pending.json', result.pending);
  await writeJson('verification.json', summary);
  await writeFormatted(
    REPORT_PATH,
    renderReport({ catalog, items, drops: sortedDrops, summary, pending: result.pending }),
  );

  console.log(JSON.stringify(summary.counts, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
