/**
 * Filtre Prisma des boss d'un raid.
 *
 * Deux façons de rattacher un boss à son raid coexistent : `raidId` (WoW
 * Forever, où tous les raids partagent une même extension et une même saison)
 * et, pour les boss sans `raidId` (Retail), l'extension, la saison et le nom
 * du raid. Un boss Retail sans `raidName` appartient au raid de sa saison.
 *
 * @param {{ id: number, name: string, gameVersion?: string | null,
 *   extension?: string | null, season?: string | null }} raid
 */
function bossesOfRaidWhere(raid) {
  const linked = { raidId: raid.id };
  if (!raid.extension || !raid.season) return linked;

  return {
    OR: [
      linked,
      {
        raidId: null,
        ...(raid.gameVersion && { gameVersion: raid.gameVersion }),
        extension: raid.extension,
        season: raid.season,
        OR: [{ raidName: raid.name }, { raidName: null }],
      },
    ],
  };
}

const RAID_SCOPE_SELECT = {
  id: true,
  name: true,
  gameVersion: true,
  extension: true,
  season: true,
};

module.exports = { bossesOfRaidWhere, RAID_SCOPE_SELECT };
