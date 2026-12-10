import blizzardService from '../../blizzard/blizzard.service';
import inviteRepo from '../../invite/invite.repository';
import { CharacterNotAttachableError } from '../realm.errors';
import { addCharacter, checkUserRealm, createRealm } from '../usecases/manageRealms';

const getRealmById = vi.fn();
const addCharacterToRealm = vi.fn();
const findRealmByOwnerId = vi.fn();
const findRealmByDetails = vi.fn();
const createRealmRow = vi.fn();
const findRealmByMemberUserId = vi.fn();
const hasCharacterWithUserId = vi.fn();

vi.mock('../realm.repository', () => ({
  default: {
    getRealmById: (...a: unknown[]) => getRealmById(...a),
    addCharacterToRealm: (...a: unknown[]) => addCharacterToRealm(...a),
    findRealmByOwnerId: (...a: unknown[]) => findRealmByOwnerId(...a),
    findRealmByDetails: (...a: unknown[]) => findRealmByDetails(...a),
    createRealm: (...a: unknown[]) => createRealmRow(...a),
    findRealmByMemberUserId: (...a: unknown[]) => findRealmByMemberUserId(...a),
    hasCharacterWithUserId: (...a: unknown[]) => hasCharacterWithUserId(...a),
  },
}));
vi.mock('../../blizzard/blizzard.service', () => ({
  default: { validateGuildExists: vi.fn(), validateUserInGuild: vi.fn() },
}));
vi.mock('../../invite/invite.repository', () => ({
  default: { getGuestMembershipsByUserId: vi.fn() },
}));

beforeEach(() => {
  getRealmById.mockReset().mockResolvedValue({ id: 3 });
  addCharacterToRealm.mockReset().mockResolvedValue(1);
  findRealmByOwnerId.mockReset().mockResolvedValue({ id: 3 });
  findRealmByDetails.mockReset().mockResolvedValue(null);
  createRealmRow.mockReset().mockResolvedValue(3);
  findRealmByMemberUserId.mockReset().mockResolvedValue(null);
  hasCharacterWithUserId.mockReset().mockResolvedValue(true);
  vi.mocked(inviteRepo.getGuestMembershipsByUserId).mockReset().mockResolvedValue([]);
  vi.mocked(blizzardService.validateGuildExists).mockReset();
  vi.mocked(blizzardService.validateUserInGuild).mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('addCharacter', () => {
  it('attaches the character to the realm', async () => {
    await expect(addCharacter(3, 10)).resolves.toEqual({ success: true });
    expect(addCharacterToRealm).toHaveBeenCalledWith(10, 3);
  });

  it('refuses a character that is missing or belongs to another realm', async () => {
    addCharacterToRealm.mockResolvedValueOnce(0);
    await expect(addCharacter(3, 10)).rejects.toBeInstanceOf(CharacterNotAttachableError);
  });

  it('answers 404 for that refusal', async () => {
    addCharacterToRealm.mockResolvedValueOnce(0);
    await expect(addCharacter(3, 10)).rejects.toMatchObject({
      statusCode: 404,
      code: 'not_found',
    });
  });

  it('refuses an unknown realm before any write', async () => {
    getRealmById.mockResolvedValueOnce(null);
    await expect(addCharacter(3, 10)).rejects.toMatchObject({ status: 404 });
    expect(addCharacterToRealm).not.toHaveBeenCalled();
  });
});

describe('checkUserRealm', () => {
  it('answers { realm: null } to a visitor without session, without querying', async () => {
    await expect(checkUserRealm(undefined)).resolves.toEqual({ realm: null });
    expect(findRealmByOwnerId).not.toHaveBeenCalled();
  });

  it('returns the realm owned by the user', async () => {
    await expect(checkUserRealm('me')).resolves.toEqual({ id: 3 });
  });

  it('looks up Retail by default, so existing callers keep their realm', async () => {
    await checkUserRealm('me');
    expect(findRealmByOwnerId).toHaveBeenCalledWith('me', 'retail');
  });

  it('looks up each lookup in the requested game version', async () => {
    findRealmByOwnerId.mockResolvedValueOnce(null);
    findRealmByMemberUserId.mockResolvedValueOnce({ id: 9, gameVersion: 'forever' });

    await expect(checkUserRealm('me', 'forever')).resolves.toEqual({
      id: 9,
      gameVersion: 'forever',
    });
    expect(findRealmByOwnerId).toHaveBeenCalledWith('me', 'forever');
    expect(findRealmByMemberUserId).toHaveBeenCalledWith('me', 'forever');
  });

  it('only returns a guest realm of the requested game version', async () => {
    findRealmByOwnerId.mockResolvedValue(null);
    vi.mocked(inviteRepo.getGuestMembershipsByUserId).mockResolvedValue([
      { realm: { id: 1, gameVersion: 'retail' } },
      { realm: { id: 2, gameVersion: 'forever' } },
    ] as never);

    await expect(checkUserRealm('me', 'forever')).resolves.toMatchObject({ id: 2 });
    await expect(checkUserRealm('me', 'retail')).resolves.toMatchObject({ id: 1 });
  });

  it('answers 404 when the user has no realm in that version', async () => {
    findRealmByOwnerId.mockResolvedValue(null);
    vi.mocked(inviteRepo.getGuestMembershipsByUserId).mockResolvedValue([
      { realm: { id: 1, gameVersion: 'retail' } },
    ] as never);

    await expect(checkUserRealm('me', 'forever')).rejects.toMatchObject({ status: 404 });
  });
});

describe('createRealm', () => {
  it('requires a Battle.net token before calling Blizzard', async () => {
    await expect(
      createRealm({ name: 'Nocturne', server: 'Hyjal', region: 'EU', ownerId: 'me' }),
    ).rejects.toMatchObject({ status: 401, message: 'Battle.net authentication required' });
    expect(createRealmRow).not.toHaveBeenCalled();
  });

  it('validates a Retail guild with Blizzard and stores it as Retail', async () => {
    vi.mocked(blizzardService.validateUserInGuild).mockResolvedValue(true as never);

    await expect(
      createRealm({
        name: 'Nocturne',
        server: 'hyjal',
        region: 'EU',
        ownerId: 'me',
        userToken: 't',
      }),
    ).resolves.toMatchObject({ id: 3, gameVersion: 'retail' });
    expect(blizzardService.validateGuildExists).toHaveBeenCalled();
    expect(createRealmRow).toHaveBeenCalledWith(expect.objectContaining({ gameVersion: 'retail' }));
  });

  describe('WoW Forever', () => {
    const forever = {
      name: 'Nocturne',
      server: 'rp',
      region: 'EU',
      ownerId: 'me',
      gameVersion: 'forever' as const,
    };

    beforeEach(() => findRealmByOwnerId.mockResolvedValue(null));

    it('creates the guild on a ruleset without calling Blizzard', async () => {
      await expect(createRealm(forever)).resolves.toEqual({
        id: 3,
        name: 'Nocturne',
        server: 'rp',
        region: 'EU',
        gameVersion: 'forever',
      });
      expect(blizzardService.validateGuildExists).not.toHaveBeenCalled();
      expect(findRealmByDetails).toHaveBeenCalledWith('Nocturne', 'rp', 'EU', 'forever');
    });

    it('refuses a ruleset that does not exist or is not open yet', async () => {
      await expect(createRealm({ ...forever, server: 'hyjal' })).rejects.toMatchObject({
        status: 400,
      });
      await expect(createRealm({ ...forever, server: 'hardcore' })).rejects.toMatchObject({
        status: 400,
      });
      expect(createRealmRow).not.toHaveBeenCalled();
    });

    it('refuses a region where Forever is not served', async () => {
      await expect(createRealm({ ...forever, region: 'CN' })).rejects.toMatchObject({
        status: 400,
      });
    });

    it('refuses a second Forever guild for the same owner', async () => {
      findRealmByOwnerId.mockResolvedValueOnce({ id: 8, gameVersion: 'forever' });
      await expect(createRealm(forever)).rejects.toMatchObject({ status: 409 });
      expect(findRealmByOwnerId).toHaveBeenCalledWith('me', 'forever');
    });
  });
});
