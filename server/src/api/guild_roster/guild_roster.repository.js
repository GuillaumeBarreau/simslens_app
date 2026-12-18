const { prisma } = require('../../data');

const ROSTER_SELECT = { id: true, realmId: true, name: true, position: true };

/** Rosters d'une guilde dans l'ordre d'affichage, avec leurs personnages actifs. */
async function listRosters(realmId) {
  const rows = await prisma.rosters.findMany({
    where: { realmId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      position: true,
      _count: { select: { characters: { where: { archived: 0, realmId } } } },
    },
  });
  return rows.map(({ _count, ...roster }) => ({ ...roster, characterCount: _count.characters }));
}

async function findRoster(id) {
  return prisma.rosters.findUnique({ where: { id }, select: ROSTER_SELECT });
}

/** Ajouté en dernière position. */
async function createRoster(realmId, name) {
  const last = await prisma.rosters.aggregate({ where: { realmId }, _max: { position: true } });
  return prisma.rosters.create({
    data: { realmId, name, position: (last._max.position ?? -1) + 1 },
    select: ROSTER_SELECT,
  });
}

async function renameRoster(id, name) {
  return prisma.rosters.update({ where: { id }, data: { name }, select: ROSTER_SELECT });
}

/** Les personnages, soirées et séries du roster perdent leur lien (ON DELETE SET NULL). */
async function deleteRoster(id) {
  await prisma.rosters.delete({ where: { id } });
}

/** Positions 0, 1, 2… dans l'ordre donné, en une transaction. */
async function reorderRosters(rosterIds) {
  await prisma.$transaction(
    rosterIds.map((id, position) => prisma.rosters.update({ where: { id }, data: { position } })),
  );
}

/** Ceux des personnages donnés qui sont dans la guilde (archivés compris). */
async function findCharacterIdsInRealm(realmId, characterIds) {
  const rows = await prisma.characters.findMany({
    where: { realmId, id: { in: characterIds } },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/** Écrit le roster des personnages de la guilde ; renvoie leur nombre. */
async function assignCharacters(realmId, characterIds, rosterId) {
  const { count } = await prisma.characters.updateMany({
    where: { realmId, id: { in: characterIds } },
    data: { rosterId },
  });
  return count;
}

module.exports = {
  listRosters,
  findRoster,
  createRoster,
  renameRoster,
  deleteRoster,
  reorderRosters,
  findCharacterIdsInRealm,
  assignCharacters,
};
