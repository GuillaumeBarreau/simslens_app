const { prisma } = require('../../data');
const { bossesOfRaidWhere, RAID_SCOPE_SELECT } = require('../raid_listed/raid_listed.bossFilter');

async function findRaidDifficultyById(id) {
  const raidDifficulty = await prisma.raid_difficulties.findUnique({
    where: { id: parseInt(id) },
    include: {
      raid: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!raidDifficulty) return null;

  return {
    id: raidDifficulty.id,
    raidId: raidDifficulty.raidId,
    difficulty: raidDifficulty.difficulty,
    raid_name: raidDifficulty.raid?.name,
  };
}

/**
 * Boss du raid `raidId`, dans l'ordre des rencontres ; [] si le raid n'existe pas.
 */
async function listBossesForRaid(raidId) {
  const raid = await prisma.raids.findUnique({
    where: { id: parseInt(raidId) },
    select: RAID_SCOPE_SELECT,
  });
  if (!raid) return [];

  return prisma.bosses.findMany({
    where: bossesOfRaidWhere(raid),
    select: {
      id: true,
      name: true,
      extension: true,
      season: true,
      raidName: true,
    },
    orderBy: {
      order: 'asc',
    },
  });
}

module.exports = {
  findRaidDifficultyById,
  listBossesForRaid,
  getById: findRaidDifficultyById,
  getBossesForRaid: listBossesForRaid,
};
