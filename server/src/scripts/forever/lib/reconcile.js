/**
 * Réconciliation des sources de butin WoW Forever (fonction pure, sans réseau).
 *
 * Règles (docs/game-versions/forever.md, « Vérification des identifiants ») :
 *
 * 1. Un objet n'est retenu que si son id existe dans la base Wowhead Forever
 *    (infobulle) : un id présent seulement dans une table communautaire est
 *    écarté (ex. casques T2 de Classic listés à tort pour Onyxia).
 * 2. Attribution à un boss :
 *    a. « wowhead » : la ligne « Dropped by » de l'infobulle nomme un PNJ du
 *       boss (catalog.json, wowheadNpcNames) ;
 *    b. « community » : à défaut de « Dropped by », au moins deux sources
 *       communautaires indépendantes placent l'objet sous le même boss.
 * 3. Toute contradiction (Wowhead et une source, ou deux sources entre elles)
 *    écarte l'objet et figure au rapport. Rien n'est tranché à la main.
 * 4. Le nom donné par chaque source doit être celui de l'infobulle.
 * 5. Une section « unknown » d'une source dit que la source ignore le boss : ce
 *    n'est ni une attribution ni une contradiction, elle ne compte pas.
 * 6. Le butin « trash » d'un raid suit la règle 2b sous l'entrée `trash` du raid
 *    (catalog.json) : au moins deux sources le rangent dans leur section trash.
 * 7. Une seule source nomme un boss du catalogue, sans « Dropped by » : l'objet
 *    est publié sous ce boss avec la preuve « unconfirmed » (SIMS-141), que
 *    l'application affiche « en attente de confirmation ». Une confirmation
 *    (règle 2) le fait passer en « wowhead » ou « community » à la génération
 *    suivante.
 */

/** Sections où une source range les objets dont elle ignore le boss. */
const UNATTRIBUTED_SECTIONS = new Set(['unknown']);
const UNATTRIBUTED = 'unattributed';

const { lootSectionsOf } = require('./catalog');

const TOKEN_SLOT_WORDS = {
  Helm: 'head',
  Pauldrons: 'shoulders',
  Chestguard: 'chest',
  Boots: 'feet',
  Gauntlets: 'hands',
  Gloves: 'hands',
  Legguards: 'legs',
  Leggings: 'legs',
  Bracers: 'wrists',
  Belt: 'waist',
};

/** Jeton de set Forever : « Corrupted <pièce> of the Warden|Sentinel|Harbinger ». */
function tokenSlotOf(tooltip) {
  if (tooltip.inventoryType) return null;
  const m = tooltip.name.match(/^Corrupted (\w+) of the (Warden|Sentinel|Harbinger)$/);
  if (!m || tooltip.classes.length === 0) return null;
  return TOKEN_SLOT_WORDS[m[1]] ?? null;
}

function bossKey(raidSlug, bossSlug) {
  return `${raidSlug}/${bossSlug}`;
}

/** Les sources n'écrivent pas les slugs pareil (del-lynar-songwood / dellynar-songwood). */
const looseSlug = (slug) => slug.replace(/[^a-z0-9]/g, '');

/** Icône standard du jeu pour un objet sans icône connue. */
const MISSING_ICON = 'inv_misc_questionmark';

/**
 * @param {object} input
 * @param {object} input.catalog         contenu de catalog.json
 * @param {Map<number, object>} input.tooltips  id Blizzard → infobulle analysée
 * @param {Record<string, Record<string, Array<{bossSlug: string, items: Array<{id: number|null, name: string}>}>>>} input.community
 *        raidSlug → nom de source → boss extraits
 */
function reconcile({ catalog, tooltips, community }) {
  const npcToBoss = new Map();
  const knownBosses = new Map();
  const looseToSlug = new Map();
  for (const raid of catalog.raids) {
    for (const boss of lootSectionsOf(raid)) {
      const key = bossKey(raid.slug, boss.slug);
      knownBosses.set(key, { raid, boss });
      looseToSlug.set(bossKey(raid.slug, looseSlug(boss.slug)), boss.slug);
      for (const npc of boss.wowheadNpcNames) npcToBoss.set(npc, key);
    }
  }

  const byName = new Map();
  for (const t of tooltips.values()) {
    const list = byName.get(t.name) ?? [];
    list.push(t.id);
    byName.set(t.name, list);
  }

  /** id → { votes: {source: bossKey|'other:<slug>'}, names: {source: name} } */
  const evidence = new Map();
  const unresolved = [];
  const unknownCommunityBosses = [];

  const note = (id, source, key, name) => {
    const e = evidence.get(id) ?? { votes: {}, names: {} };
    e.votes[source] = key;
    e.names[source] = name;
    evidence.set(id, e);
  };

  for (const [raidSlug, sources] of Object.entries(community)) {
    for (const [source, bosses] of Object.entries(sources)) {
      for (const b of bosses) {
        const bossSlug = looseToSlug.get(bossKey(raidSlug, looseSlug(b.bossSlug))) ?? b.bossSlug;
        const key = bossKey(raidSlug, bossSlug);
        const isBoss = knownBosses.has(key);
        const unattributed = !isBoss && UNATTRIBUTED_SECTIONS.has(b.bossSlug);
        if (!isBoss) unknownCommunityBosses.push({ raid: raidSlug, source, bossSlug: b.bossSlug });
        for (const item of b.items) {
          let id = item.id;
          if (id == null) {
            const ids = byName.get(item.name) ?? [];
            if (ids.length !== 1) {
              unresolved.push({
                raid: raidSlug,
                boss: b.bossSlug,
                source,
                name: item.name,
                reason: ids.length === 0 ? 'name-not-found-on-wowhead' : 'ambiguous-name',
              });
              continue;
            }
            id = ids[0];
          }
          note(
            id,
            source,
            isBoss ? key : unattributed ? UNATTRIBUTED : `other:${b.bossSlug}`,
            item.name,
          );
        }
      }
    }
  }

  // Objets que la base Wowhead attribue à un boss du catalogue, même absents
  // des sources communautaires.
  for (const t of tooltips.values()) {
    if (t.droppedBy && npcToBoss.has(t.droppedBy) && !evidence.has(t.id)) {
      evidence.set(t.id, { votes: {}, names: {} });
    }
  }

  const drops = [];
  const pending = [];
  const conflicts = [];
  const nameMismatches = [];

  for (const [id, e] of [...evidence.entries()].sort((a, b) => a[0] - b[0])) {
    const tooltip = tooltips.get(id);
    const sourceList = Object.keys(e.votes);
    if (!tooltip) {
      pending.push({
        blizzardItemId: id,
        name: Object.values(e.names)[0] ?? null,
        votes: e.votes,
        reason: 'unknown-on-wowhead-forever',
      });
      continue;
    }

    for (const [source, name] of Object.entries(e.names)) {
      if (name !== tooltip.name)
        nameMismatches.push({ id, source, sourceName: name, wowheadName: tooltip.name });
    }

    const wowheadBoss = tooltip.droppedBy ? npcToBoss.get(tooltip.droppedBy) : undefined;
    // Seules les sources qui nomment un boss ou une section (trash…) se prononcent.
    const claimingSources = sourceList.filter((s) => e.votes[s] !== UNATTRIBUTED);
    const voteKeys = claimingSources.map((s) => e.votes[s]);

    let chosen = null;
    let confidence = null;
    if (wowheadBoss) {
      const disagreeing = claimingSources.filter((s) => e.votes[s] !== wowheadBoss);
      if (disagreeing.length > 0) {
        conflicts.push({
          blizzardItemId: id,
          name: tooltip.name,
          wowheadDroppedBy: tooltip.droppedBy,
          wowheadBoss,
          votes: e.votes,
          reason: 'community-disagrees-with-wowhead',
        });
        continue;
      }
      chosen = wowheadBoss;
      confidence = 'wowhead';
    } else if (tooltip.droppedBy) {
      // Wowhead connaît une autre source (monstre non-boss, autre contenu).
      conflicts.push({
        blizzardItemId: id,
        name: tooltip.name,
        wowheadDroppedBy: tooltip.droppedBy,
        votes: e.votes,
        reason: 'wowhead-drop-source-is-not-a-catalog-boss',
      });
      continue;
    } else {
      const distinct = [...new Set(voteKeys)];
      if (distinct.length === 1 && knownBosses.has(distinct[0])) {
        chosen = distinct[0];
        confidence = voteKeys.length >= 2 ? 'community' : 'unconfirmed';
      } else {
        const onlyNonBoss = distinct.every((k) => k.startsWith('other:'));
        pending.push({
          blizzardItemId: id,
          name: tooltip.name,
          votes: e.votes,
          reason:
            distinct.length === 0
              ? 'no-boss-named'
              : onlyNonBoss
                ? 'not-a-boss-drop'
                : 'sources-disagree',
        });
        continue;
      }
    }

    const { raid, boss } = knownBosses.get(chosen);
    drops.push({
      raid: raid.slug,
      boss: boss.slug,
      blizzardItemId: id,
      name: tooltip.name,
      confidence,
      wowheadDroppedBy: tooltip.droppedBy,
      dropChance: tooltip.dropChance,
      corroboratedBy: sourceList.filter((s) => e.votes[s] === chosen).sort(),
    });
  }

  const items = [...new Set(drops.map((d) => d.blizzardItemId))].map((id) => {
    const t = tooltips.get(id);
    const tokenSlot = tokenSlotOf(t);
    return {
      blizzardId: t.id,
      name: t.name,
      quality: t.quality,
      icon: t.icon || MISSING_ICON,
      ...(t.icon ? {} : { iconMissingOnWowhead: true }),
      itemLevel: t.itemLevel,
      requiredLevel: t.requiredLevel,
      slotName: t.slotName,
      inventoryType: t.inventoryType,
      itemClass: t.itemClass,
      itemSubClass: t.itemSubClass,
      allowableClasses: t.classes,
      ...(tokenSlot ? { tokenSlot } : {}),
    };
  });

  return {
    items,
    drops,
    pending: [...pending, ...unresolved],
    conflicts,
    nameMismatches,
    unknownCommunityBosses,
  };
}

module.exports = { reconcile, tokenSlotOf, bossKey, MISSING_ICON };
