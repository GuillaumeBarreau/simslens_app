#!/usr/bin/env node
/**
 * Construit les ensembles Tier 1 de WoW Forever : pour chaque jeton de set,
 * les pièces qu'il donne par classe et la spécialisation de chaque ensemble
 * (SIMS-161).
 *
 *   cd server
 *   node src/scripts/forever/buildForeverTierSets.js
 *
 * Entrées : src/scripts/data/forever/items.json (jetons) et gear.jsonl
 * (candidats), puis les infobulles Wowhead Forever des candidats et de toutes
 * les pièces qu'elles citent. Règles : lib/tierSets.js.
 *
 * Sortie (générée, à relire et commiter) : src/scripts/data/forever/tier-sets.json,
 * chargée par seedForever.js. Le script échoue sans rien écrire si un ensemble
 * du catalogue est incomplet ou incohérent.
 */

const fs = require('fs');
const path = require('path');

const { buildTierSets, TIER_SET_SOURCES, tierPieceCandidates } = require('./lib/tierSets');
const { fetchTooltip, mapLimit } = require('./lib/wowheadTooltip');

const DATA_DIR = path.join(__dirname, '../data/forever');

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

async function main() {
  const items = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'items.json'), 'utf8'));
  const gear = fs
    .readFileSync(path.join(DATA_DIR, 'gear.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const tokens = items.filter((item) => item.tokenSlot);

  const candidates = tierPieceCandidates(gear);
  console.log(`${candidates.length} candidats, ${tokens.length} jetons`);
  const tooltips = await mapLimit(candidates, 8, (id) => withRetry(() => fetchTooltip(id)));

  // Pièces citées par un ensemble mais absentes des candidats : demandées aussi.
  const known = new Set(candidates);
  const cited = [
    ...new Set(tooltips.flatMap((t) => t?.itemSet?.pieceIds ?? []).filter((id) => !known.has(id))),
  ];
  if (cited.length > 0) {
    console.log(`${cited.length} pièces citées hors candidats`);
    tooltips.push(...(await mapLimit(cited, 8, (id) => withRetry(() => fetchTooltip(id)))));
  }

  const { sets, errors } = buildTierSets({ tokens, tooltips });
  if (errors.length > 0) {
    console.error('❌ Ensembles incohérents :');
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  const output = {
    $comment:
      'Généré par src/scripts/forever/buildForeverTierSets.js (SIMS-161) : ne pas éditer. Pièces et ensembles : infobulles Wowhead Forever ; spécialisations : sources ci-dessous, concordantes.',
    generatedAt: new Date().toISOString().slice(0, 10),
    sources: ['https://nether.wowhead.com/forever/tooltip/item/', ...TIER_SET_SOURCES],
    sets,
  };
  fs.writeFileSync(path.join(DATA_DIR, 'tier-sets.json'), `${JSON.stringify(output, null, 2)}\n`);
  console.log(`✅ ${sets.length} ensembles, ${sets.length * 6} pièces → tier-sets.json`);
}

main().catch((error) => {
  console.error('❌ buildForeverTierSets :', error);
  process.exit(1);
});
