-- SIMS-118 : source des objets (raid, craft, pvp, other) pour la wishlist WoW Forever

-- AlterTable
ALTER TABLE "items" ADD COLUMN "source" TEXT;

-- CreateIndex
CREATE INDEX "items_gameVersion_source_inventoryType_idx" ON "items"("gameVersion", "source", "inventoryType");
