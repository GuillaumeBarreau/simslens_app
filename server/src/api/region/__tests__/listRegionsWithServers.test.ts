// Régions et serveurs par version du jeu : les rulesets WoW Forever ne doivent
// jamais apparaître dans la liste des royaumes Retail, et inversement.

import regionRepo from '../region.repository';
import { listRegionsQuery } from '../region.validation';
import { listRegionsWithServers } from '../usecases/listRegionsWithServers';

const REGIONS = ['CN', 'EU', 'KR', 'NA', 'TW'].map((name, id) => ({ id, name }));

const server = (id: number, region: string, slug: string) => ({
  id,
  name: slug,
  slug,
  locale: '',
  region,
});

afterEach(() => vi.restoreAllMocks());

describe('listRegionsWithServers', () => {
  it('serves every region with the Retail realms by default', async () => {
    vi.spyOn(regionRepo, 'getAllRegions').mockResolvedValue(REGIONS as never);
    const getAllServers = vi
      .spyOn(regionRepo, 'getAllServers')
      .mockResolvedValue([server(1, 'EU', 'hyjal')] as never);

    const regions = await listRegionsWithServers();

    expect(getAllServers).toHaveBeenCalledWith('retail');
    expect(regions.map((r) => r.name)).toEqual(['CN', 'EU', 'KR', 'NA', 'TW']);
    expect(regions.find((r) => r.name === 'EU')?.servers.map((s) => s.slug)).toEqual(['hyjal']);
  });

  it('serves the Forever rulesets in the Forever regions only', async () => {
    vi.spyOn(regionRepo, 'getAllRegions').mockResolvedValue(REGIONS as never);
    const getAllServers = vi
      .spyOn(regionRepo, 'getAllServers')
      .mockResolvedValue([server(7, 'EU', 'rp'), server(8, 'NA', 'pvp')] as never);

    const regions = await listRegionsWithServers('forever');

    expect(getAllServers).toHaveBeenCalledWith('forever');
    expect(regions.map((r) => r.name)).toEqual(['EU', 'KR', 'NA', 'TW']);
    expect(regions.find((r) => r.name === 'NA')?.servers.map((s) => s.slug)).toEqual(['pvp']);
  });
});

describe('listRegionsQuery', () => {
  it('defaults to Retail and rejects an unknown version', () => {
    expect(listRegionsQuery.validate({}).value.gameVersion).toBe('retail');
    expect(listRegionsQuery.validate({ gameVersion: 'classic' }).error).toBeDefined();
  });
});
