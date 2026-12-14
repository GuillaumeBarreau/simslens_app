const { prisma } = require('../../data');
const { bossesOfRaidWhere, RAID_SCOPE_SELECT } = require('./raid_listed.bossFilter');

/**
 * @param {string} [extension] - Optional extension filter
 * @param {string} [season] - Optional season filter
 */
async function listAllRaidDifficultyPairs(extension, season) {
  const where = {};
  if (extension) where.extension = extension;
  if (season) where.season = season;

  const raids = await prisma.raids.findMany({
    where,
    include: {
      raid_difficulties: {
        include: {
          difficulty_rel: true,
        },
      },
    },
    // sortOrder : ordre de progression (WoW Forever) ; 0 partout en Retail,
    // où l'ordre alphabétique historique s'applique donc.
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });

  return raids;
}

/**
 * Boss d'une extension et d'une saison ; ceux du seul raid `raidId` s'il est
 * donné et appartient à cette portée (WoW Forever : plusieurs raids la
 * partagent). Un raid inconnu ou d'une autre portée ne filtre rien : c'est le
 * repli historique de /raids/:raidId/bosses (raid_listed.constants).
 *
 * @param {string} extension - The expansion name (e.g., "The-War-Within")
 * @param {string} season - The season name (e.g., "season-03")
 * @param {number} [raidId]
 * @returns {Promise<Array>} Array of bosses ordered by order
 */
async function getBossesByRaid(extension, season, raidId) {
  const where = { extension, season };

  if (raidId) {
    const raid = await prisma.raids.findUnique({
      where: { id: raidId },
      select: RAID_SCOPE_SELECT,
    });
    if (raid && raid.extension === extension && raid.season === season) {
      where.AND = [bossesOfRaidWhere(raid)];
    }
  }

  return prisma.bosses.findMany({
    where,
    orderBy: { order: 'asc' },
  });
}

module.exports = {
  listAllRaidDifficultyPairs,
  getBossesByRaid,
};
