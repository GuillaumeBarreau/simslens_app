// Personnages Battle.net de WoW Forever : liste du compte et liaison, par
// l'adaptateur Forever (sans royaume, nom + nom de famille, ruleset).

import { CharacterNotOwnedError } from '../blizzard.errors';
import { claimCharacter } from '../usecases/claimCharacter';
import { listMyCharacters } from '../usecases/listMyCharacters';

const getWithUserToken = vi.fn();
const getWithAppToken = vi.fn();
const listCharactersByUserId = vi.fn();
const findCharacterIdByIdentity = vi.fn();
const findCharacterIdByNameAndRealm = vi.fn();
const createCharacter = vi.fn();
const updateCharacterById = vi.fn();
const findClassWithSpecializations = vi.fn();
const fillSpecializationIfEmpty = vi.fn();
const findRealmByNameAndRegion = vi.fn();
const getRealmUserRole = vi.fn();
const getGuestMembershipsByUserId = vi.fn();

vi.mock('../../../integrations/blizzard/gameVersions/http', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getWithUserToken: (...a: unknown[]) => getWithUserToken(...a),
  getWithAppToken: (...a: unknown[]) => getWithAppToken(...a),
}));
vi.mock('../../character/character.repository', () => ({
  default: {
    listCharactersByUserId: (...a: unknown[]) => listCharactersByUserId(...a),
    findCharacterIdByIdentity: (...a: unknown[]) => findCharacterIdByIdentity(...a),
    findCharacterIdByNameAndRealm: (...a: unknown[]) => findCharacterIdByNameAndRealm(...a),
    createCharacter: (...a: unknown[]) => createCharacter(...a),
    updateCharacterById: (...a: unknown[]) => updateCharacterById(...a),
    findClassWithSpecializations: (...a: unknown[]) => findClassWithSpecializations(...a),
    fillSpecializationIfEmpty: (...a: unknown[]) => fillSpecializationIfEmpty(...a),
  },
}));
vi.mock('../../realm/realm.repository', () => ({
  default: {
    findRealmByNameAndRegion: (...a: unknown[]) => findRealmByNameAndRegion(...a),
    getRealmUserRole: (...a: unknown[]) => getRealmUserRole(...a),
  },
}));
vi.mock('../../invite/invite.repository', () => ({
  default: {
    getGuestMembershipsByUserId: (...a: unknown[]) => getGuestMembershipsByUserId(...a),
  },
}));

const SESSION = { token: 'tok', userId: 'u1' };

const ACCOUNT = {
  wow_accounts: [
    {
      characters: [
        {
          character: { href: 'https://eu.api.blizzard.com/profile/wow/character/jokerd-prime' },
          name: 'Jokerd',
          surname: 'Prime',
          level: 60,
          playable_class: { name: 'Mage', id: 8 },
        },
      ],
    },
  ],
};
const PROFILE = { ruleset: { id: 2, name: 'Normal' }, guild: { name: 'Example Guild' } };
const SPECS = {
  specialization_groups: [
    {
      is_active: true,
      specializations: [{ specialization: { name: 'Frost' }, spent_points: 31 }],
    },
  ],
};
const MAGE_FOREVER = {
  id: 8,
  name: 'mage',
  specializations: [
    { id: 701, name: 'Arcane', classId: 8, role: 'ranged' },
    { id: 702, name: 'Fire', classId: 8, role: 'ranged' },
    { id: 703, name: 'Frost', classId: 8, role: 'ranged' },
  ],
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  getWithUserToken
    .mockReset()
    .mockImplementation((_t: string, _r: string, path: string) =>
      Promise.resolve(path === '/profile/user/wow' ? ACCOUNT : PROFILE),
    );
  getWithAppToken
    .mockReset()
    .mockImplementation((_r: string, path: string) =>
      Promise.resolve(
        path.endsWith('/specializations') ? SPECS : path.endsWith('-media') ? {} : PROFILE,
      ),
    );
  listCharactersByUserId.mockReset().mockResolvedValue([]);
  findCharacterIdByIdentity.mockReset().mockResolvedValue(null);
  findCharacterIdByNameAndRealm.mockReset();
  createCharacter.mockReset().mockResolvedValue(42);
  updateCharacterById.mockReset().mockResolvedValue(undefined);
  findClassWithSpecializations.mockReset().mockResolvedValue(MAGE_FOREVER);
  fillSpecializationIfEmpty.mockReset().mockResolvedValue(true);
  findRealmByNameAndRegion
    .mockReset()
    .mockResolvedValue({ id: 21, guildName: 'Example Guild', server: 'normal' });
  getRealmUserRole.mockReset().mockResolvedValue('member');
  getGuestMembershipsByUserId.mockReset().mockResolvedValue([]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('listMyCharacters — WoW Forever', () => {
  it('liste les personnages Forever du compte, avec ruleset et guilde de la version', async () => {
    const [character] = await listMyCharacters(SESSION, { gameVersion: 'forever', region: 'eu' });

    expect(getWithUserToken).toHaveBeenCalledWith(
      'tok',
      'eu',
      '/profile/user/wow',
      'profile-forever-eu',
    );
    expect(character).toMatchObject({
      gameVersion: 'forever',
      name: 'Jokerd',
      surname: 'Prime',
      realm: { slug: 'normal', region: 'EU' },
      matchRealm: 'Example Guild',
      isLinked: false,
      existsInDb: false,
    });
    expect(findRealmByNameAndRegion).toHaveBeenCalledWith('Example Guild', 'EU', 'forever');
    expect(findCharacterIdByIdentity).toHaveBeenCalledWith({
      gameVersion: 'forever',
      name: 'Jokerd',
      surname: 'Prime',
      realm: 'normal',
      region: 'EU',
    });
  });

  it('reconnaît un personnage déjà lié par nom + nom de famille, pas un homonyme Retail', async () => {
    listCharactersByUserId.mockResolvedValueOnce([
      { name: 'Jokerd', surname: '', realm: 'hyjal', gameVersion: 'retail' },
      { name: 'Jokerd', surname: 'Prime', realm: 'normal', gameVersion: 'forever', id: 9 },
    ]);
    const [character] = await listMyCharacters(SESSION, { gameVersion: 'forever' });
    expect(character).toMatchObject({ isLinked: true, id: 9 });
  });

  it('prend la première région de la version sans région demandée', async () => {
    await listMyCharacters(SESSION, { gameVersion: 'forever' });
    expect(getWithUserToken).toHaveBeenCalledWith(
      'tok',
      'eu',
      '/profile/user/wow',
      'profile-forever-eu',
    );
  });
});

describe('claimCharacter — WoW Forever', () => {
  const INPUT = {
    gameVersion: 'forever',
    name: 'Jokerd',
    surname: 'Prime',
    realm: 'normal',
    region: 'EU',
  };

  it('crée le personnage dans le ruleset de sa guilde, avec version et nom de famille', async () => {
    await expect(claimCharacter(SESSION, INPUT)).resolves.toEqual({
      success: true,
      created: true,
      realmId: 21,
      characterId: 42,
    });
    expect(createCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        gameVersion: 'forever',
        name: 'Jokerd',
        surname: 'Prime',
        realm: 'normal',
        region: 'EU',
        class: 'mage',
        realmId: 21,
        status: 'pending',
      }),
    );
  });

  it('pose la spé active Forever (arbre le plus investi) sur le nouveau personnage', async () => {
    await claimCharacter(SESSION, INPUT);
    expect(findClassWithSpecializations).toHaveBeenCalledWith('mage', 'forever');
    expect(fillSpecializationIfEmpty).toHaveBeenCalledWith(42, {
      spec: 'Frost',
      specializationId: 703,
    });
    // Pas de niveau d'objet dans l'API Forever : jamais écrit à 0.
    expect(updateCharacterById.mock.calls[0][1]).not.toHaveProperty('ilvl');
  });

  it('refuse un personnage du même nom mais d’un autre nom de famille', async () => {
    await expect(claimCharacter(SESSION, { ...INPUT, surname: 'Autre' })).rejects.toBeInstanceOf(
      CharacterNotOwnedError,
    );
    expect(createCharacter).not.toHaveBeenCalled();
  });

  it('rattache un personnage Forever déjà connu (importé du roster)', async () => {
    findCharacterIdByIdentity.mockResolvedValueOnce({ id: 7, realmId: 21 });
    await expect(claimCharacter(SESSION, INPUT)).resolves.toEqual({
      success: true,
      updated: true,
      characterId: 7,
    });
    expect(updateCharacterById).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ userId: 'u1', realmId: 21, class: 'mage' }),
    );
    expect(findCharacterIdByNameAndRealm).not.toHaveBeenCalled();
  });

  it('n’accepte pas un ruleset inventé quand la guilde n’est pas enregistrée', async () => {
    findRealmByNameAndRegion.mockResolvedValueOnce(null);
    getGuestMembershipsByUserId.mockResolvedValueOnce([{ realmId: 8 }]);
    await expect(claimCharacter(SESSION, { ...INPUT, realm: 'inventé' })).rejects.toMatchObject({
      code: 'character_without_realm',
    });
  });
});
