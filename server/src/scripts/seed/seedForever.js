/**
 * Données de référence de WoW Forever : spécialisations, régions et rulesets,
 * raids et difficultés, boss, objets, butin et jetons de set.
 *
 * Rejouable : chaque ligne est créée ou mise à jour (upsert), rien de Retail
 * n'est touché. Les données viennent de src/scripts/data/forever/, construites
 * et vérifiées par src/scripts/forever/buildForeverData.js
 * (docs/game-versions/forever-new-raid.md).
 */

const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const dotenv = require('dotenv');

const { lootSectionsOf, TRASH_ORDER, TRASH_SLUG } = require('../forever/lib/catalog');
const { loadGameVersions } = require('../forever/lib/loadGameVersions');

dotenv.config({ path: path.join(__dirname, '../../../.env') });

const GAME_VERSION = 'forever';
const DATA_DIR = path.join(__dirname, '../data/forever');

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));

/** Groupe de jeton (Warden, Sentinel, Harbinger) tiré de son nom. */
function tokenGroupOf(name) {
  const m = name.match(/ of the (\w+)$/);
  return m ? m[1].toLowerCase() : 'token';
}

async function seedForever(prisma) {
  const { getGameVersion, toInternalItemId } = loadGameVersions();
  const version = getGameVersion(GAME_VERSION);
  const catalog = readJson('catalog.json');
  const { specializations } = readJson('specializations.json');
  const items = readJson('items.json');
  const drops = readJson('drops.json');
  // Ensembles Tier 1 : pièces de chaque jeton, par classe et spé (SIMS-161).
  const { sets: tierSets } = readJson('tier-sets.json');
  // Rôle du butin de raid (buildForeverGear.js) : id Blizzard → tank, healer, dps ou null.
  const raidRoles = readJson('raid-roles.json');
  // Équipement hors raid (buildForeverGear.js) : un objet JSON par ligne.
  const gear = fs
    .readFileSync(path.join(DATA_DIR, 'gear.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const { extension, season } = catalog.scope;

  console.log('🌲 WoW Forever : données de référence…');

  // Régions et rulesets (Forever n'a pas de royaumes nommés)
  for (const region of version.regions) {
    await prisma.regions.upsert({
      where: { name: region.code },
      update: {},
      create: { name: region.code },
    });
    for (const ruleset of version.rulesets.filter((r) => !r.upcoming)) {
      await prisma.servers.upsert({
        where: {
          gameVersion_slug_region: {
            gameVersion: GAME_VERSION,
            slug: ruleset.slug,
            region: region.code,
          },
        },
        update: { name: ruleset.name, category: 'ruleset' },
        create: {
          gameVersion: GAME_VERSION,
          name: ruleset.name,
          slug: ruleset.slug,
          locale: '',
          category: 'ruleset',
          region: region.code,
        },
      });
    }
  }
  console.log(`  ${version.regions.length} régions × rulesets`);

  // Spécialisations (ids Blizzard propres à Forever)
  const classes = await prisma.classes.findMany({ select: { id: true, name: true } });
  const classId = new Map(classes.map((c) => [c.name, c.id]));
  for (const spec of specializations) {
    const cid = classId.get(spec.class);
    if (!cid) throw new Error(`Classe absente de la base : ${spec.class} (lancer seedClasses)`);
    await prisma.specializations.upsert({
      where: {
        gameVersion_name_classId: { gameVersion: GAME_VERSION, name: spec.name, classId: cid },
      },
      update: { role: spec.role, blizzardSpecId: spec.blizzardSpecId },
      create: {
        gameVersion: GAME_VERSION,
        name: spec.name,
        classId: cid,
        role: spec.role,
        blizzardSpecId: spec.blizzardSpecId,
      },
    });
  }
  console.log(`  ${specializations.length} spécialisations`);

  // Raids, difficultés, boss
  const difficulties = await prisma.difficulties.findMany({ select: { name: true } });
  const knownDifficulties = new Set(difficulties.map((d) => d.name));
  for (const raid of catalog.raids) {
    const raidData = {
      gameVersion: GAME_VERSION,
      name: raid.name,
      slug: raid.slug,
      description: raid.zone,
      extension,
      season,
      status: raid.status,
      releasedAt: raid.releasedAt ? new Date(raid.releasedAt) : null,
      maxPlayers: raid.maxPlayers,
      sortOrder: raid.sortOrder,
    };
    await prisma.raids.upsert({
      where: { id: raid.id },
      update: raidData,
      create: { id: raid.id, ...raidData },
    });

    for (const difficulty of version.difficulties) {
      if (!knownDifficulties.has(difficulty)) {
        throw new Error(`Difficulté absente de la base : ${difficulty} (lancer seedDifficulties)`);
      }
      const image = `ui-ej-${difficulty}`;
      await prisma.raid_difficulties.upsert({
        where: { raidId_difficulty: { raidId: raid.id, difficulty } },
        update: {},
        create: {
          raidId: raid.id,
          difficulty,
          image_button: `${image}-button`,
          image_button_small: `${image}-button-small`,
          image_background: `${image}-background`,
        },
      });
    }

    // Rencontres dans l'ordre du catalogue, puis l'entrée « Trash » du raid (butin
    // hors rencontre), toujours en dernier.
    for (const [index, boss] of lootSectionsOf(raid).entries()) {
      const bossData = {
        gameVersion: GAME_VERSION,
        raidId: raid.id,
        slug: boss.slug,
        name: boss.name,
        extension,
        season,
        raidName: raid.name,
        order: boss.slug === TRASH_SLUG ? TRASH_ORDER : index + 1,
        icon: null,
        encounterId: boss.encounterId ?? null,
        formerNames: boss.formerNames ?? [],
      };
      await prisma.bosses.upsert({
        where: { id: boss.id },
        update: bossData,
        create: { id: boss.id, ...bossData },
      });
    }
  }
  console.log(`  ${catalog.raids.length} raids`);

  // Objets : id interne réservé, id Blizzard conservé. Le butin de raid porte la
  // source « raid » ; l'équipement hors raid porte la sienne (craft, pvp, other).
  const itemUpsert = (item, source) => {
    const id = toInternalItemId(GAME_VERSION, item.blizzardId);
    const data = {
      gameVersion: GAME_VERSION,
      blizzardId: item.blizzardId,
      name: item.name,
      icon: item.icon,
      quality: item.quality,
      itemLevel: item.itemLevel ?? 0,
      requiredLevel: item.requiredLevel,
      inventoryType: item.inventoryType,
      itemClass: item.itemClass,
      itemSubClass: item.itemSubClass,
      allowableClasses: item.allowableClasses.length ? JSON.stringify(item.allowableClasses) : null,
      source,
      role: item.role ?? raidRoles[item.blizzardId] ?? null,
    };
    return prisma.items.upsert({ where: { id }, update: data, create: { id, ...data } });
  };
  for (const item of items) await itemUpsert(item, 'raid');
  console.log(`  ${items.length} objets de raid`);

  // Pièces Tier 1 (SIMS-161) : listées dans gear.jsonl, mais obtenues par un
  // jeton de raid. Elles portent la source « raid » : la wishlist les propose
  // sous le jeton, pas dans « Autres sources ».
  const gearById = new Map(gear.map((item) => [item.blizzardId, item]));
  const tierPieces = tierSets.flatMap((set) =>
    Object.values(set.pieces).map((piece) => {
      const item = gearById.get(piece.blizzardId);
      if (!item) throw new Error(`Pièce de set absente de gear.jsonl : ${piece.blizzardId}`);
      return item;
    }),
  );
  for (const item of tierPieces) await itemUpsert(item, 'raid');
  console.log(`  ${tierPieces.length} pièces de set`);

  const raidItemIds = new Set([...items, ...tierPieces].map((item) => item.blizzardId));
  const otherGear = gear.filter((item) => !raidItemIds.has(item.blizzardId));
  const BATCH = 200;
  for (let start = 0; start < otherGear.length; start += BATCH) {
    await prisma.$transaction(
      otherGear.slice(start, start + BATCH).map((item) => itemUpsert(item, item.source)),
    );
  }
  console.log(`  ${otherGear.length} objets hors raid`);

  // Objets qui ne sont plus publiés (ex. verts retirés par SIMS-145) : ils sortent
  // des catégories de la wishlist, mais la ligne reste, pour les vœux déjà posés.
  const publishedIds = [...items, ...tierPieces, ...otherGear].map((item) =>
    toInternalItemId(GAME_VERSION, item.blizzardId),
  );
  const retired = await prisma.items.updateMany({
    where: {
      gameVersion: GAME_VERSION,
      source: { in: ['craft', 'pvp', 'other'] },
      id: { notIn: publishedIds },
    },
    data: { source: null },
  });
  console.log(`  ${retired.count} objets retirés des catégories`);

  // Butin : la table de chaque boss Forever est remplacée par celle des données
  const bossIdBySlug = new Map(
    catalog.raids.flatMap((r) => lootSectionsOf(r).map((b) => [`${r.slug}/${b.slug}`, b.id])),
  );
  const foreverBossIds = [...bossIdBySlug.values()];
  await prisma.$transaction([
    prisma.boss_drop.deleteMany({ where: { bossId: { in: foreverBossIds } } }),
    prisma.boss_drop.createMany({
      data: drops.map((d) => ({
        bossId: bossIdBySlug.get(`${d.raid}/${d.boss}`),
        itemId: toInternalItemId(GAME_VERSION, d.blizzardItemId),
        confirmed: d.confidence !== 'unconfirmed',
      })),
    }),
  ]);
  console.log(`  ${drops.length} associations boss → objet`);

  // Jetons de set (SIMS-161) : comme sur Retail, chaque jeton est relié aux
  // pièces qu'il donne à chaque classe — une par ensemble, donc par spé ou rôle
  // (tier-sets.json, construit par buildForeverTierSets.js). Les deux ids sont
  // des ids internes, comme partout ailleurs dans la base.
  const tokenRows = [];
  const classNameById = new Map(classes.map((c) => [c.id, c.name]));
  const blizzardClassToName = {
    1: 'warrior',
    2: 'paladin',
    3: 'hunter',
    4: 'rogue',
    5: 'priest',
    7: 'shaman',
    8: 'mage',
    9: 'warlock',
    11: 'druid',
  };
  const tokenById = new Map(items.filter((i) => i.tokenSlot).map((i) => [i.blizzardId, i]));
  for (const set of tierSets) {
    const className = blizzardClassToName[set.classId];
    if (!className || ![...classNameById.values()].includes(className)) {
      throw new Error(`Classe inconnue ${set.classId} pour l'ensemble ${set.name}`);
    }
    for (const [slot, piece] of Object.entries(set.pieces)) {
      const token = tokenById.get(piece.tokenId);
      if (!token || token.tokenSlot !== slot || !token.allowableClasses.includes(set.classId)) {
        throw new Error(`Jeton ${piece.tokenId} incohérent pour ${piece.name} (${set.name})`);
      }
      tokenRows.push({
        tokenItemId: toInternalItemId(GAME_VERSION, token.blizzardId),
        rewardItemId: toInternalItemId(GAME_VERSION, piece.blizzardId),
        class: className,
        slot,
        tokenType: tokenGroupOf(token.name),
        setName: set.name,
        specs: set.specs,
        extension,
        season,
      });
    }
  }
  await prisma.$transaction([
    prisma.item_tokens.deleteMany({ where: { extension, season } }),
    prisma.item_tokens.createMany({ data: tokenRows }),
  ]);
  console.log(`  ${tokenRows.length} lignes de jetons de set`);
  console.log('✅ WoW Forever prêt.');
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    await seedForever(prisma);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('❌ seedForever :', error);
    process.exit(1);
  });
}

module.exports = { seedForever };
