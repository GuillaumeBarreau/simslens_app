const { prisma } = require('../../data');

/** Réglages d'un rôle dans une guilde : écarts aux valeurs par défaut. */
async function findRoleOverrides(realmId, role) {
  return prisma.realm_role_permissions.findMany({
    where: { realmId, role },
    select: { permission: true, granted: true },
  });
}

/** Réglages de tous les rôles d'une guilde. */
async function findRealmOverrides(realmId) {
  return prisma.realm_role_permissions.findMany({
    where: { realmId },
    select: { role: true, permission: true, granted: true },
  });
}

/** Remplace les réglages d'un rôle, en une transaction. */
async function replaceRoleOverrides(realmId, role, overrides) {
  await prisma.$transaction([
    prisma.realm_role_permissions.deleteMany({ where: { realmId, role } }),
    prisma.realm_role_permissions.createMany({
      data: overrides.map(({ permission, granted }) => ({ realmId, role, permission, granted })),
    }),
  ]);
}

module.exports = { findRoleOverrides, findRealmOverrides, replaceRoleOverrides };
