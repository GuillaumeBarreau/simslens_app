-- SIMS-159 : les groupes de raid hebdomadaires sont remplacés par des sous-rosters
-- permanents (rosters), un roster par personnage, rattachables aux soirées et aux
-- séries. Les groupes ont été supprimés en prod avant cette migration : pas de reprise.

-- DropForeignKey
ALTER TABLE "raid_events" DROP CONSTRAINT "raid_events_raidGroupId_fkey";

-- DropForeignKey
ALTER TABLE "raid_groups" DROP CONSTRAINT "raid_groups_realmId_fkey";

-- DropForeignKey
ALTER TABLE "raid_groups" DROP CONSTRAINT "raid_groups_raidId_fkey";

-- DropForeignKey
ALTER TABLE "raid_group_members" DROP CONSTRAINT "raid_group_members_groupId_fkey";

-- DropIndex
DROP INDEX "idx_raid_events_raidGroupId";

-- AlterTable
ALTER TABLE "characters" ADD COLUMN     "rosterId" INTEGER;

-- AlterTable
ALTER TABLE "raid_events" DROP COLUMN "raidGroupId",
ADD COLUMN     "rosterId" INTEGER;

-- AlterTable
ALTER TABLE "raid_event_series" ADD COLUMN     "rosterId" INTEGER;

-- DropTable
DROP TABLE "raid_groups";

-- DropTable
DROP TABLE "raid_group_members";

-- CreateTable
CREATE TABLE "rosters" (
    "id" SERIAL NOT NULL,
    "realmId" INTEGER NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rosters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_rosters_realm_position" ON "rosters"("realmId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "uq_rosters_realm_name" ON "rosters"("realmId", "name");

-- CreateIndex
CREATE INDEX "idx_characters_rosterId" ON "characters"("rosterId");

-- CreateIndex
CREATE INDEX "idx_raid_events_rosterId" ON "raid_events"("rosterId");

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_rosterId_fkey" FOREIGN KEY ("rosterId") REFERENCES "rosters"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "raid_events" ADD CONSTRAINT "raid_events_rosterId_fkey" FOREIGN KEY ("rosterId") REFERENCES "rosters"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "raid_event_series" ADD CONSTRAINT "raid_event_series_rosterId_fkey" FOREIGN KEY ("rosterId") REFERENCES "rosters"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "rosters" ADD CONSTRAINT "rosters_realmId_fkey" FOREIGN KEY ("realmId") REFERENCES "realms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
