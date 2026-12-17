-- SIMS-141 : butin cité par une seule source, publié « en attente de confirmation ».
-- Les associations existantes restent confirmées (valeur par défaut).

-- AlterTable
ALTER TABLE "boss_drop" ADD COLUMN "confirmed" BOOLEAN NOT NULL DEFAULT true;
