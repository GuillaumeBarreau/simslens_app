-- SIMS-149 : verrouillage des wishlists par les officiers.
-- Aucune guilde n'est verrouillée par défaut (comportement inchangé).

-- AlterTable
ALTER TABLE "realms" ADD COLUMN "wishlistLocked" BOOLEAN NOT NULL DEFAULT false;
