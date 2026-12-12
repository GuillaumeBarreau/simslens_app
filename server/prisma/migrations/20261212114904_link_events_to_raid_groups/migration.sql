/*
  Warnings:

  - You are about to drop the `raid_group_sessions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "raid_group_sessions" DROP CONSTRAINT "raid_group_sessions_groupId_fkey";

-- AlterTable
ALTER TABLE "raid_events" ADD COLUMN     "raidGroupId" INTEGER;

-- DropTable
DROP TABLE "raid_group_sessions";

-- CreateIndex
CREATE INDEX "idx_raid_events_raidGroupId" ON "raid_events"("raidGroupId");

-- AddForeignKey
ALTER TABLE "raid_events" ADD CONSTRAINT "raid_events_raidGroupId_fkey" FOREIGN KEY ("raidGroupId") REFERENCES "raid_groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
