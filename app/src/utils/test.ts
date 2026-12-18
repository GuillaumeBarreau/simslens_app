import { iconBackgroundStyle } from './resolveIconPath';

describe('iconBackgroundStyle (SIMS-169)', () => {
  it('layers the Wowhead icon under the Blizzard one, shown when Blizzard does not serve it', () => {
    expect(iconBackgroundStyle('inv_chest_cloth_raidmagehyjalc60_d_01')).toEqual({
      backgroundImage:
        'url(https://render.worldofwarcraft.com/us/icons/56/inv_chest_cloth_raidmagehyjalc60_d_01.jpg), ' +
        'url(https://wow.zamimg.com/images/wow/icons/large/inv_chest_cloth_raidmagehyjalc60_d_01.jpg)',
    });
  });

  it('sets no background without icon', () => {
    expect(iconBackgroundStyle(undefined)).toEqual({});
    expect(iconBackgroundStyle(null)).toEqual({});
    expect(iconBackgroundStyle('')).toEqual({});
  });
});
