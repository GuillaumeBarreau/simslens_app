-- SIMS-126 : rôle visé par un objet (tank, healer, dps), déduit de ses statistiques

-- AlterTable
ALTER TABLE "items" ADD COLUMN "role" TEXT;
