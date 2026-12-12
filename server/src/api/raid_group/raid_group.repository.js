const { prisma } = require('../../data');

const GROUP_INCLUDE = {
  raid: { select: { id: true, name: true, maxPlayers: true, image_button_small: true } },
  members: { orderBy: { id: 'asc' } },
  sessions: { orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
};

async function findAll({ realmId, weekStart, raidId }) {
  return prisma.raid_groups.findMany({
    where: { realmId, weekStart, ...(raidId ? { raidId } : {}) },
    include: GROUP_INCLUDE,
    orderBy: [{ raidId: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  });
}

async function findById(id) {
  return prisma.raid_groups.findUnique({ where: { id }, include: GROUP_INCLUDE });
}

async function belongsToRealm(id, realmId) {
  const group = await prisma.raid_groups.findFirst({
    where: { id, realmId },
    select: { id: true },
  });
  return !!group;
}

async function findRealmGameVersion(realmId) {
  const realm = await prisma.realms.findUnique({
    where: { id: realmId },
    select: { gameVersion: true },
  });
  return realm ? realm.gameVersion : null;
}

async function findRaid(raidId) {
  return prisma.raids.findUnique({
    where: { id: raidId },
    select: { id: true, gameVersion: true, status: true, maxPlayers: true },
  });
}

async function findGroupNames({ realmId, raidId, weekStart }) {
  const groups = await prisma.raid_groups.findMany({
    where: { realmId, raidId, weekStart },
    select: { name: true },
  });
  return groups.map((group) => group.name);
}

async function create(data) {
  return prisma.raid_groups.create({
    data: {
      realmId: data.realmId,
      raidId: data.raidId,
      weekStart: data.weekStart,
      name: data.name,
      note: data.note || null,
      createdBy: String(data.createdBy),
    },
    include: GROUP_INCLUDE,
  });
}

async function update(id, data) {
  return prisma.raid_groups.update({ where: { id }, data, include: GROUP_INCLUDE });
}

/** Supprime le groupe ; ses affectations et ses sessions partent en cascade. */
async function remove(id) {
  return prisma.raid_groups.delete({ where: { id } });
}

/** Affectation du joueur pour ce raid et cette semaine, avec son groupe. */
async function findAssignment({ realmId, raidId, weekStart, userId }) {
  return prisma.raid_group_members.findUnique({
    where: {
      realmId_raidId_weekStart_userId: { realmId, raidId, weekStart, userId: String(userId) },
    },
    include: { group: { select: { id: true, name: true } } },
  });
}

function memberData(group, userId, role) {
  return {
    groupId: group.id,
    realmId: group.realmId,
    raidId: group.raidId,
    weekStart: group.weekStart,
    userId: String(userId),
    role,
  };
}

async function addMember(group, userId, role) {
  return prisma.raid_group_members.create({ data: memberData(group, userId, role) });
}

/**
 * Déplace un joueur : retire son affectation actuelle pour ce raid et cette
 * semaine, puis l'affecte au groupe donné, dans une seule transaction.
 */
async function moveMember(group, userId, role) {
  return prisma.$transaction(async (tx) => {
    await tx.raid_group_members.deleteMany({
      where: {
        realmId: group.realmId,
        raidId: group.raidId,
        weekStart: group.weekStart,
        userId: String(userId),
      },
    });
    return tx.raid_group_members.create({ data: memberData(group, userId, role) });
  });
}

/** Limité au groupe : count vaut 0 si le joueur n'en est pas membre. */
async function updateMemberRole(groupId, userId, role) {
  return prisma.raid_group_members.updateMany({
    where: { groupId, userId: String(userId) },
    data: { role },
  });
}

/** Limité au groupe : count vaut 0 si le joueur n'en est pas membre. */
async function removeMember(groupId, userId) {
  return prisma.raid_group_members.deleteMany({ where: { groupId, userId: String(userId) } });
}

async function addSession(groupId, data) {
  return prisma.raid_group_sessions.create({
    data: { groupId, date: data.date, startTime: data.startTime, endTime: data.endTime },
  });
}

/** Limité au groupe : count vaut 0 si la session n'en fait pas partie. */
async function updateSession(groupId, sessionId, data) {
  return prisma.raid_group_sessions.updateMany({
    where: { id: sessionId, groupId },
    data: { date: data.date, startTime: data.startTime, endTime: data.endTime },
  });
}

/** Limité au groupe : count vaut 0 si la session n'en fait pas partie. */
async function removeSession(groupId, sessionId) {
  return prisma.raid_group_sessions.deleteMany({ where: { id: sessionId, groupId } });
}

module.exports = {
  findAll,
  findById,
  belongsToRealm,
  findRealmGameVersion,
  findRaid,
  findGroupNames,
  create,
  update,
  remove,
  findAssignment,
  addMember,
  moveMember,
  updateMemberRole,
  removeMember,
  addSession,
  updateSession,
  removeSession,
};
