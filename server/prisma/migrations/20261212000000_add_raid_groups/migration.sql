-- SIMS-096 : groupes de raid hebdomadaires, affectations des joueurs et sessions

-- CreateTable
CREATE TABLE "raid_groups" (
    "id" SERIAL NOT NULL,
    "realmId" INTEGER NOT NULL,
    "raidId" INTEGER NOT NULL,
    "weekStart" DATE NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "note" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "raid_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raid_group_members" (
    "id" SERIAL NOT NULL,
    "groupId" INTEGER NOT NULL,
    "realmId" INTEGER NOT NULL,
    "raidId" INTEGER NOT NULL,
    "weekStart" DATE NOT NULL,
    "userId" TEXT NOT NULL,
    "role" VARCHAR(20) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raid_group_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raid_group_sessions" (
    "id" SERIAL NOT NULL,
    "groupId" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "startTime" VARCHAR(5) NOT NULL,
    "endTime" VARCHAR(5) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raid_group_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_raid_groups_realm_week" ON "raid_groups"("realmId", "weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "uq_raid_groups_name" ON "raid_groups"("realmId", "raidId", "weekStart", "name");

-- CreateIndex
CREATE INDEX "idx_raid_group_members_groupId" ON "raid_group_members"("groupId");

-- CreateIndex
CREATE INDEX "idx_raid_group_members_userId" ON "raid_group_members"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "uq_raid_group_members_weekly_lock" ON "raid_group_members"("realmId", "raidId", "weekStart", "userId");

-- CreateIndex
CREATE INDEX "idx_raid_group_sessions_groupId" ON "raid_group_sessions"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "uq_raid_group_sessions_slot" ON "raid_group_sessions"("groupId", "date", "startTime");

-- AddForeignKey
ALTER TABLE "raid_groups" ADD CONSTRAINT "raid_groups_realmId_fkey" FOREIGN KEY ("realmId") REFERENCES "realms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raid_groups" ADD CONSTRAINT "raid_groups_raidId_fkey" FOREIGN KEY ("raidId") REFERENCES "raids"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raid_group_members" ADD CONSTRAINT "raid_group_members_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "raid_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raid_group_sessions" ADD CONSTRAINT "raid_group_sessions_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "raid_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

