const { bossesOfRaidWhere } = require('../raid_listed.bossFilter');

describe('bossesOfRaidWhere', () => {
  it('matches the bosses linked to the raid, or the legacy ones of its season and name', () => {
    const raid = {
      id: 4,
      name: 'Manaforge Omega',
      gameVersion: 'retail',
      extension: 'The-War-Within',
      season: 'season-03',
    };

    expect(bossesOfRaidWhere(raid)).toEqual({
      OR: [
        { raidId: 4 },
        {
          raidId: null,
          gameVersion: 'retail',
          extension: 'The-War-Within',
          season: 'season-03',
          OR: [{ raidName: 'Manaforge Omega' }, { raidName: null }],
        },
      ],
    });
  });

  // WoW Forever : trois raids partagent Forever/progression, chacun a ses boss par raidId.
  it('never matches the bosses linked to another raid of the same season', () => {
    const where = bossesOfRaidWhere({
      id: 12,
      name: "Onyxia's Lair",
      gameVersion: 'forever',
      extension: 'Forever',
      season: 'progression',
    });

    expect(where.OR[0]).toEqual({ raidId: 12 });
    expect(where.OR[1]).toMatchObject({ raidId: null, gameVersion: 'forever' });
  });

  it('only follows the link for a raid without extension or season', () => {
    expect(bossesOfRaidWhere({ id: 7, name: 'X', extension: null, season: null })).toEqual({
      raidId: 7,
    });
  });
});
