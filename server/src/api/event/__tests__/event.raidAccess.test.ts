import { EventRaidNotAvailableError } from '../event.errors';
import { assertRaidOfRealm } from '../event.raidAccess';

const findRaidVersionScope = vi.fn();

vi.mock('../event.repository', () => ({
  default: { findRaidVersionScope: (...a: unknown[]) => findRaidVersionScope(...a) },
}));

beforeEach(() => {
  findRaidVersionScope.mockReset();
});

describe('assertRaidOfRealm', () => {
  it.each([null, undefined])('checks nothing without a raid (%s)', async (raidDifficultyId) => {
    await expect(assertRaidOfRealm(raidDifficultyId, 3)).resolves.toBeUndefined();
    expect(findRaidVersionScope).not.toHaveBeenCalled();
  });

  it('accepts a raid of the game version of the guild', async () => {
    findRaidVersionScope.mockResolvedValue({
      raidGameVersion: 'forever',
      realmGameVersion: 'forever',
    });

    await expect(assertRaidOfRealm(8, 3)).resolves.toBeUndefined();
    expect(findRaidVersionScope).toHaveBeenCalledWith(8, 3);
  });

  it.each([
    ['a Retail raid in a WoW Forever guild', 'retail', 'forever'],
    ['a WoW Forever raid in a Retail guild', 'forever', 'retail'],
    ['an unknown raid', null, 'retail'],
    ['an unknown guild', 'retail', null],
  ])('refuses %s', async (_label, raidGameVersion, realmGameVersion) => {
    findRaidVersionScope.mockResolvedValue({ raidGameVersion, realmGameVersion });

    const error = await assertRaidOfRealm(8, 3).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(EventRaidNotAvailableError);
    expect(error).toMatchObject({ statusCode: 400, code: 'raid_not_available' });
  });
});
