// Personnages WoW Forever : version, ruleset et région tirés de la guilde,
// identité prénom + nom, spés de la version, profil lu dans l'API Forever
// (jamais l'API Retail) ; revendication par code d'invitation.

import { UnknownCharacterClassError } from '../character.errors';
import { claimCharacterWithInvite } from '../usecases/claimCharacterWithInvite';
import { createCharacter } from '../usecases/createCharacter';

const getRealmScope = vi.fn();
const findCharacterIdByNameAndRealm = vi.fn();
const findCharacterIdByIdentity = vi.fn();
const findClassWithSpecializations = vi.fn();
const createCharacterRow = vi.fn();
const findRealmByInviteCode = vi.fn();
const claimCharacterWithInviteCode = vi.fn();
const getCharacterEnrichedData = vi.fn();
const getWithAppToken = vi.fn();

vi.mock('../character.repository', () => ({
  default: {
    getRealmScope: (...a: unknown[]) => getRealmScope(...a),
    findCharacterIdByNameAndRealm: (...a: unknown[]) => findCharacterIdByNameAndRealm(...a),
    findCharacterIdByIdentity: (...a: unknown[]) => findCharacterIdByIdentity(...a),
    findClassWithSpecializations: (...a: unknown[]) => findClassWithSpecializations(...a),
    createCharacter: (...a: unknown[]) => createCharacterRow(...a),
    findRealmByInviteCode: (...a: unknown[]) => findRealmByInviteCode(...a),
    claimCharacterWithInviteCode: (...a: unknown[]) => claimCharacterWithInviteCode(...a),
  },
}));
vi.mock('../../../integrations/blizzard/api', () => ({
  getCharacterEnrichedData: (...a: unknown[]) => getCharacterEnrichedData(...a),
}));
vi.mock('../../../integrations/blizzard/gameVersions/http', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getWithAppToken: (...a: unknown[]) => getWithAppToken(...a),
}));

/** API Forever : profil, vignette, spécialisations (arbre le plus investi : Feral Combat). */
function answerForeverApi(_region: string, path: string) {
  if (path.endsWith('/character-media')) {
    return Promise.resolve({
      assets: [
        {
          key: 'avatar',
          value:
            'https://render.worldofwarcraft.com/forever-eu/character/6841/254/423166-avatar.jpg',
        },
      ],
    });
  }
  if (path.endsWith('/specializations')) {
    return Promise.resolve({
      specialization_groups: [
        {
          is_active: true,
          specializations: [
            { specialization: { id: 134, name: 'Feral Combat' }, spent_points: 31 },
            { specialization: { id: 573, name: 'Restoration' }, spent_points: 20 },
          ],
        },
      ],
    });
  }
  return Promise.resolve({ ruleset: { id: 3, name: 'RP' }, guild: { name: 'Example Guild' } });
}

// Spés Forever du druide (ids internes de la base, ids Blizzard dans le seed)
const DRUID_FOREVER = {
  id: 11,
  name: 'druid',
  specializations: [
    { id: 501, name: 'Balance', classId: 11, role: 'ranged' },
    { id: 502, name: 'Feral Combat', classId: 11, role: 'melee' },
    { id: 503, name: 'Restoration', classId: 11, role: 'healer' },
  ],
};
const DK_FOREVER = { id: 6, name: 'death_knight', specializations: [] };

const FOREVER_GUILD = { gameVersion: 'forever', server: 'rp', region: 'EU' };

beforeEach(() => {
  for (const fn of [
    getRealmScope,
    findCharacterIdByNameAndRealm,
    findCharacterIdByIdentity,
    findClassWithSpecializations,
    createCharacterRow,
    findRealmByInviteCode,
    claimCharacterWithInviteCode,
    getCharacterEnrichedData,
    getWithAppToken,
  ]) {
    fn.mockReset();
  }
  getWithAppToken.mockImplementation(answerForeverApi);
  getRealmScope.mockResolvedValue(FOREVER_GUILD);
  findCharacterIdByIdentity.mockResolvedValue(null);
  findClassWithSpecializations.mockImplementation(async (name: string) =>
    name === 'druid' ? DRUID_FOREVER : name === 'death_knight' ? DK_FOREVER : null,
  );
  createCharacterRow.mockResolvedValue(77);
});

describe('createCharacter — WoW Forever', () => {
  const input = { name: 'Thalia', surname: 'Brightwind', class: 'Druid', realm: 'ignored' };

  it('takes the version, ruleset and region from the guild, never from the client', async () => {
    await createCharacter({ ...input, region: 'KR', specializationId: 502 }, 9);

    expect(getRealmScope).toHaveBeenCalledWith(9);
    expect(findClassWithSpecializations).toHaveBeenCalledWith('druid', 'forever');
    expect(createCharacterRow).toHaveBeenCalledWith(
      expect.objectContaining({
        gameVersion: 'forever',
        name: 'Thalia',
        surname: 'Brightwind',
        realm: 'rp',
        region: 'EU',
        spec: 'Feral Combat',
        specializationId: 502,
        realmId: 9,
      }),
    );
  });

  it('reads the Forever profile by first name + surname, never the Retail API', async () => {
    await createCharacter(input, 9);
    expect(getCharacterEnrichedData).not.toHaveBeenCalled();
    expect(getWithAppToken).toHaveBeenCalledWith(
      'eu',
      '/profile/wow/character/thalia-brightwind',
      'profile-forever-eu',
    );
    expect(createCharacterRow).toHaveBeenCalledWith(
      expect.objectContaining({ thumbnail: '6841/254/423166-avatar.jpg', ilvl: 0 }),
    );
  });

  it('still creates a character that the Forever API does not know yet', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    getWithAppToken.mockRejectedValueOnce({ response: { status: 404 } });
    await expect(createCharacter(input, 9)).resolves.toMatchObject({ id: 77 });
  });

  it('checks duplicates on the full identity (first and last name)', async () => {
    findCharacterIdByIdentity.mockResolvedValueOnce({ id: 5, realmId: 9 });

    await expect(createCharacter(input, 9)).rejects.toMatchObject({ statusCode: 409 });
    expect(findCharacterIdByIdentity).toHaveBeenCalledWith({
      gameVersion: 'forever',
      name: 'Thalia',
      surname: 'Brightwind',
      realm: 'rp',
      region: 'EU',
    });
    expect(findCharacterIdByNameAndRealm).not.toHaveBeenCalled();
  });

  it('refuses a class that has no spec in Forever', async () => {
    await expect(createCharacter({ ...input, class: 'death_knight' }, 9)).rejects.toBeInstanceOf(
      UnknownCharacterClassError,
    );
  });

  it('keeps Retail unchanged: no surname, Retail specs, Blizzard enrichment', async () => {
    getRealmScope.mockResolvedValueOnce({ gameVersion: 'retail', server: 'hyjal', region: 'EU' });
    getCharacterEnrichedData.mockResolvedValueOnce({ ilvl: 640 });

    await createCharacter({ ...input, realm: 'hyjal' }, 3);

    expect(findClassWithSpecializations).toHaveBeenCalledWith('druid', 'retail');
    expect(getCharacterEnrichedData).toHaveBeenCalled();
    expect(createCharacterRow).toHaveBeenCalledWith(
      expect.objectContaining({ gameVersion: 'retail', surname: '', realm: 'hyjal', ilvl: 640 }),
    );
    // Retail : comportement historique, le personnage n'est pas rangé dans la guilde ici
    expect(createCharacterRow.mock.calls[0][0]).not.toHaveProperty('realmId');
  });
});

describe('claimCharacterWithInvite', () => {
  const claim = {
    code: 'ABCDEFGH2345',
    name: 'Thalia',
    surname: 'Brightwind',
    class: 'druid',
    specializationId: 503,
  };
  const realm = {
    id: 9,
    guildName: 'Nocturne',
    server: 'rp',
    region: 'EU',
    gameVersion: 'forever',
  };

  beforeEach(() => {
    findRealmByInviteCode.mockResolvedValue({ id: 9, gameVersion: 'forever' });
  });

  it('creates a pending character with the Forever spec of the class', async () => {
    claimCharacterWithInviteCode.mockResolvedValue({
      status: 'created',
      realm,
      characterId: 12,
      characterStatus: 'pending',
    });

    await expect(claimCharacterWithInvite(claim, 'user-1')).resolves.toEqual({
      characterId: 12,
      realm,
      status: 'pending',
      created: true,
      alreadyLinked: false,
    });
    expect(claimCharacterWithInviteCode).toHaveBeenCalledWith({
      code: 'ABCDEFGH2345',
      userId: 'user-1',
      expectedGameVersion: 'forever',
      character: {
        name: 'Thalia',
        surname: 'Brightwind',
        class: 'druid',
        spec: 'Restoration',
        specializationId: 503,
      },
    });
  });

  it('refuses a Retail guild: Retail characters are claimed through Battle.net', async () => {
    findRealmByInviteCode.mockResolvedValueOnce({ id: 3, gameVersion: 'retail' });

    await expect(claimCharacterWithInvite(claim, 'user-1')).rejects.toMatchObject({ status: 400 });
    expect(claimCharacterWithInviteCode).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown code before any write', async () => {
    findRealmByInviteCode.mockResolvedValueOnce(null);

    await expect(claimCharacterWithInvite(claim, 'user-1')).rejects.toMatchObject({ status: 404 });
    expect(claimCharacterWithInviteCode).not.toHaveBeenCalled();
  });

  it.each([
    ['expired', 410],
    ['max_uses_reached', 410],
    ['already_guest', 409],
    ['already_claimed', 409],
    ['other_realm', 409],
    ['wrong_version', 400],
  ])('maps the %s refusal to HTTP %i', async (status, httpStatus) => {
    claimCharacterWithInviteCode.mockResolvedValue({ status });

    await expect(claimCharacterWithInvite(claim, 'user-1')).rejects.toMatchObject({
      status: httpStatus,
    });
  });

  it('refuses a spec of another class', async () => {
    await expect(
      claimCharacterWithInvite({ ...claim, specializationId: 999 }, 'user-1'),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(claimCharacterWithInviteCode).not.toHaveBeenCalled();
  });
});
