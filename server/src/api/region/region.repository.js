const { prisma } = require('../../data');

async function getAllRegions() {
  return await prisma.regions.findMany({
    orderBy: {
      name: 'asc',
    },
  });
}

/**
 * @param {string} regionName
 * @param {string} [gameVersion] 'retail' par défaut
 */
async function getServersByRegion(regionName, gameVersion = 'retail') {
  return await prisma.servers.findMany({
    where: {
      gameVersion,
      region: regionName,
    },
    orderBy: {
      name: 'asc',
    },
  });
}

/**
 * Serveurs d'une version : royaumes Retail, ou rulesets WoW Forever.
 * @param {string} [gameVersion] 'retail' par défaut
 */
async function getAllServers(gameVersion = 'retail') {
  return await prisma.servers.findMany({
    where: { gameVersion },
    orderBy: [{ region: 'asc' }, { name: 'asc' }],
  });
}

module.exports = {
  getAllRegions,
  getServersByRegion,
  getAllServers,
};
