/**
 * Rapport de vérification des données WoW Forever
 * (docs/game-versions/forever-data-report.md), généré par buildForeverData.js.
 */

const REASONS = {
  'unknown-on-wowhead-forever': 'id absent de la base Wowhead Forever',
  'single-source': 'une seule source, sans « Dropped by » Wowhead',
  'sources-disagree': 'les sources ne citent pas le même boss',
  'name-not-found-on-wowhead': 'nom introuvable dans la base Wowhead Forever (pas d’id)',
  'ambiguous-name': 'nom porté par plusieurs ids',
  'community-disagrees-with-wowhead': 'une source contredit le « Dropped by » Wowhead',
  'wowhead-drop-source-is-not-a-catalog-boss': 'Wowhead attribue l’objet à un PNJ hors catalogue',
  'not-a-boss-drop': 'classé hors boss (trash) par les sources',
  'no-boss-named': 'aucune source ne nomme de boss (section « unknown »)',
};

const CONFIDENCE = {
  wowhead: 'Wowhead « Dropped by »',
  community: '≥ 2 sources communautaires',
  unconfirmed: '**une seule source, en attente de confirmation**',
};

const { lootSectionsOf } = require('./catalog');

const esc = (text) => String(text ?? '').replace(/\|/g, '\\|');

function iconStatus(item) {
  if (item.iconMissingOnWowhead) return 'absente de Wowhead (icône « ? » du jeu)';
  const icon = item.verification?.icon;
  if (!icon) return 'non contrôlée';
  const ok = Object.entries(icon)
    .filter(([, status]) => status === 200)
    .map(([cdn]) => cdn);
  return ok.length ? ok.join(' + ') : '**aucun CDN**';
}

function renderReport({ catalog, items, drops, summary, pending }) {
  const itemById = new Map(items.map((i) => [i.blizzardId, i]));
  const lines = [];
  const c = summary.counts;

  lines.push('# WoW Forever : rapport de vérification des données');
  lines.push('');
  lines.push(
    '> Fichier **généré** par `node src/scripts/forever/buildForeverData.js` (dossier `server/`) : ne pas l’éditer à la main. Méthode : [forever.md](forever.md#vérification-des-identifiants).',
  );
  lines.push('');
  lines.push(`Généré le ${summary.generatedAt}.`);
  lines.push('');
  lines.push('## Synthèse');
  lines.push('');
  lines.push('| Mesure | Valeur |');
  lines.push('| --- | --- |');
  lines.push(`| Raids | ${c.raids} |`);
  lines.push(`| Boss (catalogue) | ${c.bosses} |`);
  lines.push(`| Ids interrogés sur Wowhead Forever | ${summary.scannedIds} |`);
  lines.push(`| Objets connus de Wowhead Forever parmi eux | ${summary.knownOnWowhead} |`);
  lines.push(`| Objets retenus | ${c.items} |`);
  lines.push(`| Associations boss → objet retenues | ${c.drops} |`);
  lines.push(`| … prouvées par le « Dropped by » Wowhead | ${c.dropsByConfidence.wowhead} |`);
  lines.push(`| … prouvées par ≥ 2 sources communautaires | ${c.dropsByConfidence.community} |`);
  lines.push(
    `| … citées par une seule source (publiées « en attente de confirmation ») | ${c.dropsByConfidence.unconfirmed} |`,
  );
  lines.push(`| Écartées : en attente de preuve | ${c.pending} |`);
  lines.push(`| Écartées : contradictions | ${c.conflicts} |`);
  lines.push(`| Noms divergents entre source et Wowhead | ${c.nameMismatches} |`);
  lines.push(`| Icônes contrôlées | ${summary.iconsChecked} |`);
  lines.push('');

  lines.push('## Sources communautaires lues');
  lines.push('');
  lines.push('| Raid | Source | Résultat |');
  lines.push('| --- | --- | --- |');
  for (const s of summary.sources) {
    const result = s.error ? `**échec** : ${esc(s.error)}` : `${s.bosses} boss, ${s.items} objets`;
    lines.push(`| ${s.raid} | [${s.source}](${s.url}) | ${result} |`);
  }
  lines.push('');

  if (summary.blizzardApi) {
    const served = summary.blizzardApi.filter((r) => r.status === 200);
    const diverging = served.filter((r) => r.mismatches.length > 0);
    lines.push('## API Blizzard officielle (static-forever-eu)');
    lines.push('');
    lines.push(
      `${served.length} objet(s) sur ${summary.blizzardApi.length} servis par l’API officielle ; les autres répondent 404 (butin de raid masqué jusqu’à son premier drop). Divergences de champs : ${diverging.length}.`,
    );
    for (const r of diverging) lines.push(`- ${r.blizzardId} : ${r.mismatches.join(', ')}`);
    lines.push('');
  }

  for (const raid of catalog.raids) {
    const raidDrops = drops.filter((d) => d.raid === raid.slug);
    lines.push(`## ${raid.name}`);
    lines.push('');
    lines.push(
      `${raid.maxPlayers} joueurs, ${raid.zone}, ${raid.status === 'released' ? `ouvert le ${raid.releasedAt}` : 'à venir'}. ${raid.bossOrderNote}`,
    );
    lines.push('');
    for (const boss of lootSectionsOf(raid)) {
      const bossDrops = raidDrops.filter((d) => d.boss === boss.slug);
      const former = boss.formerNames?.length
        ? ` (ancien nom : ${boss.formerNames.join(', ')})`
        : '';
      lines.push(`### ${boss.name}${former}`);
      lines.push('');
      if (bossDrops.length === 0) {
        lines.push('Aucun objet prouvé à ce jour.');
        lines.push('');
        continue;
      }
      lines.push('| Id | Objet | iLvl | Emplacement | Preuve | Chance | Icône |');
      lines.push('| --- | --- | --- | --- | --- | --- | --- |');
      for (const d of bossDrops) {
        const item = itemById.get(d.blizzardItemId);
        const proof = `${CONFIDENCE[d.confidence]}${d.corroboratedBy.length ? ` + ${d.corroboratedBy.join(', ')}` : ''}`;
        const slot = item.tokenSlot ? `jeton (${item.tokenSlot})` : (item.slotName ?? '—');
        lines.push(
          `| [${d.blizzardItemId}](https://www.wowhead.com/forever/item=${d.blizzardItemId}) | ${esc(d.name)} | ${item.itemLevel ?? '—'} | ${esc(slot)} | ${proof} | ${d.dropChance != null ? `${d.dropChance} %` : '—'} | ${iconStatus(item)} |`,
        );
      }
      lines.push('');
    }
  }

  lines.push('## Écartés');
  lines.push('');
  lines.push(
    'Ces objets ne sont **pas** importés. Ils le seront quand une preuve suffisante existera (nouvelle exécution du script).',
  );
  lines.push('');
  if (summary.conflicts.length) {
    lines.push('### Contradictions');
    lines.push('');
    lines.push('| Id | Objet | Raison | Wowhead | Sources |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const x of summary.conflicts) {
      lines.push(
        `| ${x.blizzardItemId} | ${esc(x.name)} | ${REASONS[x.reason] ?? x.reason} | ${esc(x.wowheadDroppedBy ?? '—')} | ${esc(JSON.stringify(x.votes))} |`,
      );
    }
    lines.push('');
  }
  lines.push('### En attente de preuve');
  lines.push('');
  lines.push('| Id | Objet | Raison | Sources |');
  lines.push('| --- | --- | --- | --- |');
  for (const p of pending) {
    const votes = p.votes ? JSON.stringify(p.votes) : `${p.source} → ${p.raid}/${p.boss}`;
    lines.push(
      `| ${p.blizzardItemId ?? '—'} | ${esc(p.name)} | ${REASONS[p.reason] ?? p.reason} | ${esc(votes)} |`,
    );
  }
  lines.push('');

  if (summary.nameMismatches.length) {
    lines.push('### Noms divergents');
    lines.push('');
    for (const m of summary.nameMismatches) {
      lines.push(
        `- ${m.id} : ${m.source} « ${esc(m.sourceName)} », Wowhead « ${esc(m.wowheadName)} »`,
      );
    }
    lines.push('');
  }

  if (summary.unknownCommunityBosses.length) {
    lines.push('### Sections communautaires hors catalogue');
    lines.push('');
    lines.push(
      'Sections que les sources présentent comme un boss mais absentes du catalogue (trash, légendaire, jetons…) : leurs objets ne sont retenus que si Wowhead les attribue à un boss du catalogue.',
    );
    lines.push('');
    for (const u of summary.unknownCommunityBosses)
      lines.push(`- ${u.raid} / ${u.source} : \`${u.bossSlug}\``);
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

module.exports = { renderReport };
