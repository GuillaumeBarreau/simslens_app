const { prisma } = require('../../data');

const GROUP_INCLUDE = {
  raid: { select: { id: true, name: true, maxPlayers: true, image_button_small: true } },
  members: { orderBy: { id: 'asc' } },
  // Soirées du calendrier du groupe, avec la réponse de chaque inscrit : membres
  // comme candidats (joueurs hors groupe qui ont répondu à la soirée).
  events: {
    orderBy: { startTime: 'asc' },
    select: {
      id: true,
      title: true,
      startTime: true,
      endTime: true,
      status: true,
      signups: {
        orderBy: { createdAt: 'asc' },
        select: {
          status: true,
          role: true,
          lateTime: true,
          characterId: true,
          character: { select: { userId: true } },
        },
      },
    },
  },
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

/**
 * Supprime le groupe ; ses affectations partent en cascade. Ses soirées
 * restent au calendrier, sans lien (clé étrangère SET NULL).
 */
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

/** Soirées à venir du groupe : seules celles-ci suivent les changements de composition. */
async function findUpcomingEventIds(groupId, now) {
  const events = await prisma.raid_events.findMany({
    where: { raidGroupId: groupId, status: 'SCHEDULED', startTime: { gt: now } },
    select: { id: true },
  });
  return events.map((event) => event.id);
}

/** Groupe auquel une soirée est réservée, ou null. */
async function findEventGroup(eventId) {
  const event = await prisma.raid_events.findUnique({
    where: { id: eventId },
    select: { raid_group: { select: { id: true, name: true } } },
  });
  return event ? event.raid_group : null;
}

/** Rôle du compte dans le groupe, ou null s'il n'en est pas membre. */
async function findMemberRole(groupId, userId) {
  const member = await prisma.raid_group_members.findFirst({
    where: { groupId, userId: String(userId) },
    select: { role: true },
  });
  return member ? member.role : null;
}

/** Comptes membres du groupe, ou null si le groupe n'existe plus. */
async function findMemberUserIds(groupId) {
  const group = await prisma.raid_groups.findUnique({
    where: { id: groupId },
    select: { members: { select: { userId: true } } },
  });
  return group ? group.members.map((member) => String(member.userId)) : null;
}

/** Comptes déjà inscrits à la soirée, quel que soit le statut ou le personnage. */
async function findSignedUpUserIds(eventId) {
  const signups = await prisma.raid_signups.findMany({
    where: { eventId },
    select: { character: { select: { userId: true } } },
  });
  return signups.map((signup) => signup.character.userId).filter(Boolean);
}

/**
 * Personnage avec lequel inscrire chaque compte : son plus ancien personnage
 * validé de la guilde. Le joueur peut ensuite en choisir un autre.
 */
async function findDefaultCharacters(realmId, userIds) {
  if (userIds.length === 0) return new Map();
  const characters = await prisma.characters.findMany({
    where: {
      realmId,
      userId: { in: userIds.map(String) },
      archived: 0,
      status: { not: 'pending' },
    },
    select: { id: true, userId: true },
    orderBy: { id: 'asc' },
  });
  const byUser = new Map();
  for (const character of characters) {
    if (!byUser.has(character.userId)) byUser.set(character.userId, character.id);
  }
  return byUser;
}

async function createSignups(signups) {
  if (signups.length === 0) return { count: 0 };
  return prisma.raid_signups.createMany({ data: signups, skipDuplicates: true });
}

/** Retire toutes les inscriptions du compte (tous personnages) sur ces soirées. */
async function removeUserSignups(eventIds, userId) {
  if (eventIds.length === 0) return { count: 0 };
  return prisma.raid_signups.deleteMany({
    where: { eventId: { in: eventIds }, character: { userId: String(userId) } },
  });
}

async function updateUserSignupRole(eventIds, userId, role) {
  if (eventIds.length === 0) return { count: 0 };
  return prisma.raid_signups.updateMany({
    where: { eventId: { in: eventIds }, character: { userId: String(userId) } },
    data: { role },
  });
}

/**
 * Recrée dans la semaine `weekStart` les groupes donnés (nom, note, membres),
 * en une transaction. Les membres qui ont quitté la guilde sont écartés par
 * l'appelant.
 */
async function copyGroups({ realmId, raidId, weekStart, createdBy, groups }) {
  return prisma.$transaction(async (tx) => {
    const created = [];
    for (const source of groups) {
      const group = await tx.raid_groups.create({
        data: {
          realmId,
          raidId,
          weekStart,
          name: source.name,
          note: source.note || null,
          createdBy: String(createdBy),
        },
      });
      if (source.members.length > 0) {
        await tx.raid_group_members.createMany({
          data: source.members.map((member) => ({
            groupId: group.id,
            realmId,
            raidId,
            weekStart,
            userId: String(member.userId),
            role: member.role,
          })),
          skipDuplicates: true,
        });
      }
      created.push(group.id);
    }
    return created;
  });
}

/** Comptes qui ont encore un rôle ou un personnage dans la guilde. */
async function findRealmUserIds(realmId, userIds) {
  if (userIds.length === 0) return new Set();
  const ids = userIds.map(String);
  const [owners, characters] = await Promise.all([
    prisma.realm_owners.findMany({
      where: { realmId, ownerId: { in: ids } },
      select: { ownerId: true },
    }),
    prisma.characters.findMany({
      where: { realmId, userId: { in: ids }, archived: 0 },
      select: { userId: true },
    }),
  ]);
  return new Set([...owners.map((o) => o.ownerId), ...characters.map((c) => c.userId)]);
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
  findUpcomingEventIds,
  findEventGroup,
  findMemberRole,
  findMemberUserIds,
  findSignedUpUserIds,
  findDefaultCharacters,
  createSignups,
  removeUserSignups,
  updateUserSignupRole,
  copyGroups,
  findRealmUserIds,
};
