-- Versions du jeu (Retail / WoW Forever) — docs/game-versions/README.md
--
-- Ajoute la colonne "gameVersion" ('retail' par défaut) aux tables dont les
-- identifiants n'ont de sens que dans une version du jeu : royaumes/rulesets
-- (servers), guildes (realms), personnages, spécialisations, raids, boss et
-- objets. Toutes les lignes existantes deviennent 'retail' : aucune donnée
-- n'est modifiée ni supprimée.
--
-- Les contraintes d'unicité incluent désormais la version :
--   servers   (gameVersion, slug, region)
--   realms    (gameVersion, region, server, guildName), FK vers servers
--   raids     (gameVersion, name) et (gameVersion, instanceId)
--   specializations (gameVersion, name, classId)
--   characters (gameVersion, name, surname, realm, region) : un personnage
--     Forever s'identifie par prénom + nom de famille dans sa région.
--     Pour Retail (surname = ''), la contrainte devient (name, realm, region) :
--     deux royaumes homonymes de régions différentes ne se bloquent plus.
--   items     (gameVersion, blizzardId) : id interne distinct de l'id Blizzard
--     pour Forever (plage réservée 1 000 000 000 + id Blizzard).
--
-- Raids : statut (released/upcoming), date de sortie, taille, ordre, pour la
-- progression continue de Forever. Boss : raidId (FK), slug, encounterId
-- officiel (quand il est vérifié), anciens noms.

-- DropForeignKey
ALTER TABLE "realms" DROP CONSTRAINT "realms_server_region_fkey";

-- DropIndex
DROP INDEX "unique_character_name_realm";

-- DropIndex
DROP INDEX "raids_instanceId_key";

-- DropIndex
DROP INDEX "raids_name_key";

-- DropIndex
DROP INDEX "realms_region_server_guildName_key";

-- DropIndex
DROP INDEX "servers_slug_region_key";

-- DropIndex
DROP INDEX "specializations_name_classId_key";

-- AlterTable
ALTER TABLE "bosses" ADD COLUMN     "encounterId" INTEGER,
ADD COLUMN     "formerNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail',
ADD COLUMN     "raidId" INTEGER,
ADD COLUMN     "slug" TEXT;

-- AlterTable
ALTER TABLE "characters" ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail',
ADD COLUMN     "surname" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "items" ADD COLUMN     "blizzardId" INTEGER,
ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail',
ADD COLUMN     "requiredLevel" INTEGER;

-- AlterTable
ALTER TABLE "raids" ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail',
ADD COLUMN     "maxPlayers" INTEGER,
ADD COLUMN     "releasedAt" TIMESTAMP(3),
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'released';

-- AlterTable
ALTER TABLE "realms" ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail';

-- AlterTable
ALTER TABLE "servers" ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail';

-- AlterTable
ALTER TABLE "specializations" ADD COLUMN     "gameVersion" TEXT NOT NULL DEFAULT 'retail';

-- CreateIndex
CREATE INDEX "bosses_gameVersion_idx" ON "bosses"("gameVersion");

-- CreateIndex
CREATE UNIQUE INDEX "unique_character_identity" ON "characters"("gameVersion", "name", "surname", "realm", "region");

-- CreateIndex
CREATE UNIQUE INDEX "items_gameVersion_blizzardId_key" ON "items"("gameVersion", "blizzardId");

-- CreateIndex
CREATE UNIQUE INDEX "raids_gameVersion_name_key" ON "raids"("gameVersion", "name");

-- CreateIndex
CREATE UNIQUE INDEX "raids_gameVersion_instanceId_key" ON "raids"("gameVersion", "instanceId");

-- CreateIndex
CREATE UNIQUE INDEX "realms_gameVersion_region_server_guildName_key" ON "realms"("gameVersion", "region", "server", "guildName");

-- CreateIndex
CREATE UNIQUE INDEX "servers_gameVersion_slug_region_key" ON "servers"("gameVersion", "slug", "region");

-- CreateIndex
CREATE UNIQUE INDEX "specializations_gameVersion_name_classId_key" ON "specializations"("gameVersion", "name", "classId");

-- AddForeignKey
ALTER TABLE "realms" ADD CONSTRAINT "realms_gameVersion_server_region_fkey" FOREIGN KEY ("gameVersion", "server", "region") REFERENCES "servers"("gameVersion", "slug", "region") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bosses" ADD CONSTRAINT "bosses_raidId_fkey" FOREIGN KEY ("raidId") REFERENCES "raids"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Reprise : l'id interne des objets Retail est l'id Blizzard.
UPDATE "items" SET "blizzardId" = "id" WHERE "blizzardId" IS NULL;

-- Reprise : rattache les boss Retail existants à leur raid (même nom,
-- extension et saison). Les boss sans raid correspondant restent à NULL.
UPDATE "bosses" AS b
SET "raidId" = r."id"
FROM "raids" AS r
WHERE b."raidId" IS NULL
  AND b."raidName" = r."name"
  AND b."extension" = r."extension"
  AND b."season" = r."season"
  AND r."gameVersion" = 'retail';
