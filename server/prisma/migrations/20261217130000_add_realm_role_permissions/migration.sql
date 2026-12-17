-- SIMS-150 : droits des rôles propres à une guilde.
-- Seuls les écarts aux valeurs par défaut (role_*.json) sont enregistrés : table vide,
-- comportement inchangé.

-- CreateTable
CREATE TABLE "realm_role_permissions" (
    "id" SERIAL NOT NULL,
    "realmId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "realm_role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "realm_role_permissions_realmId_role_permission_key" ON "realm_role_permissions"("realmId", "role", "permission");

-- AddForeignKey
ALTER TABLE "realm_role_permissions" ADD CONSTRAINT "realm_role_permissions_realmId_fkey" FOREIGN KEY ("realmId") REFERENCES "realms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

