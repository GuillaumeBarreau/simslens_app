-- SIMS-161 : un jeton de set WoW Forever donne, pour une classe, une pièce de
-- l'ensemble choisi (une par spécialisation ou rôle). La ligne garde le nom de
-- l'ensemble et les spécialisations visées. Retail : null et liste vide.

-- AlterTable
ALTER TABLE "item_tokens" ADD COLUMN     "setName" TEXT,
ADD COLUMN     "specs" TEXT[] DEFAULT ARRAY[]::TEXT[];
