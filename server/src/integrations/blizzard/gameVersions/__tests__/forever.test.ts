// Adaptateur WoW Forever : formes de réponse relevées dans l'API le 2026-12-10
// (docs/game-versions/forever.md, « API Blizzard »).

import { blizzardAdapterOf } from '..';
import {
  dominantTalentTree,
  foreverAdapter,
  foreverCharacterSlug,
  foreverGuildSlug,
} from '../forever';

const getWithUserToken = vi.fn();
const getWithAppToken = vi.fn();

vi.mock('../http', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getWithUserToken: (...a: unknown[]) => getWithUserToken(...a),
  getWithAppToken: (...a: unknown[]) => getWithAppToken(...a),
}));

const ACCOUNT = {
  wow_accounts: [
    {
      id: 1,
      characters: [
        {
          character: {
            href: 'https://eu.api.blizzard.com/profile/wow/character/jokerd-prime?namespace=profile-forever-eu',
          },
          name: 'Jokerd',
          surname: 'Prime',
          id: 423166,
          level: 60,
          playable_class: { key: { href: '' }, name: 'Mage', id: 8 },
          playable_race: { name: 'Undead', id: 5 },
          faction: { type: 'HORDE', name: 'Horde' },
        },
      ],
    },
  ],
};

const PROFILE = {
  ruleset: { name: 'Normal', id: 2 },
  guild: { name: 'Example Guild', id: 12345, slug: 'example-guild' },
  character_class: { name: 'Mage', id: 8 },
};

const SPECS = {
  specialization_groups: [
    {
      is_active: true,
      specializations: [
        { specialization: { id: 237, name: 'Arcane' }, spent_points: 32 },
        { specialization: { id: 8, name: 'Fire' }, spent_points: 16 },
        { specialization: { id: 6, name: 'Frost' }, spent_points: 3 },
      ],
    },
    {
      is_active: false,
      specializations: [
        { specialization: { id: 237, name: 'Arcane' }, spent_points: 18 },
        { specialization: { id: 6, name: 'Frost' }, spent_points: 33 },
      ],
    },
  ],
};

beforeEach(() => {
  getWithUserToken.mockReset();
  getWithAppToken.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('adaptateurs par version', () => {
  it('donne l’adaptateur de chaque version, Retail par défaut', () => {
    expect(blizzardAdapterOf('forever')).toBe(foreverAdapter);
    expect(blizzardAdapterOf(null)).not.toBe(foreverAdapter);
    expect(blizzardAdapterOf('classic')).toBe(blizzardAdapterOf('retail'));
  });
});

describe('slug d’un personnage Forever', () => {
  it('est « nom-nom-de-famille » en minuscules', () => {
    expect(foreverCharacterSlug('Jokerd', 'Prime')).toBe('jokerd-prime');
    expect(foreverCharacterSlug(' Thalia ', ' Brightwind ')).toBe('thalia-brightwind');
  });
});

describe('spé active (arbre le plus investi du groupe actif)', () => {
  it('prend l’arbre le plus investi du groupe de talents actif', () => {
    expect(dominantTalentTree(SPECS)).toBe('Arcane');
  });

  it('suit le groupe actif quand la double spécialisation bascule', () => {
    const switched = {
      specialization_groups: SPECS.specialization_groups.map((g) => ({
        ...g,
        is_active: !g.is_active,
      })),
    };
    expect(dominantTalentTree(switched)).toBe('Frost');
  });

  it('ne devine pas : égalité, aucun point ou réponse vide donnent null', () => {
    const tie = {
      specialization_groups: [
        {
          is_active: true,
          specializations: [
            { specialization: { name: 'Arcane' }, spent_points: 20 },
            { specialization: { name: 'Fire' }, spent_points: 20 },
          ],
        },
      ],
    };
    expect(dominantTalentTree(tie)).toBeNull();
    expect(dominantTalentTree({ specialization_groups: [{ is_active: true }] })).toBeNull();
    expect(dominantTalentTree(null)).toBeNull();
  });
});

describe('personnages du compte Battle.net', () => {
  it('lit la liste dans profile-forever-<région>, avec le jeton de l’utilisateur', async () => {
    getWithUserToken.mockResolvedValueOnce(ACCOUNT);
    const characters = await foreverAdapter.listAccountCharacters('tok', 'NA', false);
    expect(getWithUserToken).toHaveBeenCalledWith(
      'tok',
      'us',
      '/profile/user/wow',
      'profile-forever-us',
    );
    expect(characters).toEqual([
      expect.objectContaining({
        gameVersion: 'forever',
        name: 'Jokerd',
        surname: 'Prime',
        slug: 'jokerd-prime',
        level: 60,
        playable_class: { id: 8, name: 'Mage' },
        guild: null,
        realm: { slug: '', region: 'NA' },
      }),
    ]);
  });

  it('lit le ruleset et la guilde sur le profil de chaque personnage', async () => {
    getWithUserToken.mockResolvedValueOnce(ACCOUNT).mockResolvedValueOnce(PROFILE);
    const [character] = await foreverAdapter.listAccountCharacters('tok', 'EU', true);
    expect(getWithUserToken).toHaveBeenLastCalledWith(
      'tok',
      'eu',
      '/profile/wow/character/jokerd-prime',
      'profile-forever-eu',
    );
    expect(character.realm).toEqual({ slug: 'normal', name: 'Normal', region: 'EU' });
    expect(character.guild).toMatchObject({ name: 'Example Guild', slug: 'example-guild' });
  });

  it('garde le personnage quand son profil est illisible (ni ruleset ni guilde)', async () => {
    getWithUserToken
      .mockResolvedValueOnce(ACCOUNT)
      .mockRejectedValueOnce({ response: { status: 404 } });
    const [character] = await foreverAdapter.listAccountCharacters('tok', 'EU', true);
    expect(character).toMatchObject({ name: 'Jokerd', guild: null, realm: { slug: '' } });
  });

  it('ignore un ruleset inconnu du registre au lieu de le deviner', async () => {
    getWithUserToken
      .mockResolvedValueOnce(ACCOUNT)
      .mockResolvedValueOnce({ ...PROFILE, ruleset: { id: 99, name: 'Seasonal' } });
    const [character] = await foreverAdapter.listAccountCharacters('tok', 'EU', true);
    expect(character.realm.slug).toBe('');
  });

  it('retrouve la guilde d’un personnage sur son profil', async () => {
    getWithUserToken.mockResolvedValueOnce(PROFILE);
    const guild = await foreverAdapter.findGuildName('tok', {
      gameVersion: 'forever',
      name: 'Jokerd',
      surname: 'Prime',
      slug: 'jokerd-prime',
      realm: { slug: '', region: 'EU' },
      playable_class: { name: 'Mage' },
      guild: null,
    });
    expect(guild).toBe('Example Guild');
  });
});

describe('fiche d’un personnage', () => {
  const ref = { name: 'Jokerd', surname: 'Prime', realm: 'normal', region: 'EU' };

  function answer(_region: string, path: string) {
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
    if (path.endsWith('/specializations')) return Promise.resolve(SPECS);
    return Promise.resolve(PROFILE);
  }

  it('lit profil, vignette et spé active, sans niveau d’objet ni Mythique+', async () => {
    getWithAppToken.mockImplementation(answer);
    await expect(foreverAdapter.fetchCharacterSnapshot(ref)).resolves.toEqual({
      ilvl: null,
      thumbnail: '6841/254/423166-avatar.jpg',
      activeSpec: 'Arcane',
      mythicPlus: null,
    });
    expect(getWithAppToken).toHaveBeenCalledWith(
      'eu',
      '/profile/wow/character/jokerd-prime',
      'profile-forever-eu',
    );
  });

  it('laisse remonter un personnage introuvable (404)', async () => {
    getWithAppToken.mockRejectedValueOnce({ response: { status: 404 } });
    await expect(foreverAdapter.fetchCharacterSnapshot(ref)).rejects.toMatchObject({
      response: { status: 404 },
    });
  });

  it('garde la fiche quand vignette ou spés sont illisibles', async () => {
    getWithAppToken.mockImplementation((_region: string, path: string) =>
      path === '/profile/wow/character/jokerd-prime'
        ? Promise.resolve(PROFILE)
        : Promise.reject(new Error('down')),
    );
    await expect(foreverAdapter.fetchCharacterSnapshot(ref)).resolves.toEqual({
      ilvl: null,
      thumbnail: null,
      activeSpec: null,
      mythicPlus: null,
    });
  });

  it('lit la spé active seule sur /specializations', async () => {
    getWithAppToken.mockResolvedValueOnce(SPECS);
    await expect(foreverAdapter.fetchActiveSpec(ref)).resolves.toBe('Arcane');
    expect(getWithAppToken).toHaveBeenCalledWith(
      'eu',
      '/profile/wow/character/jokerd-prime/specializations',
      'profile-forever-eu',
    );
  });
});

describe('findGuild', () => {
  beforeEach(() => getWithAppToken.mockReset());

  it('adresse la guilde sans royaume, par son slug', async () => {
    expect(foreverGuildSlug('  Example   Guild ')).toBe('example-guild');

    getWithAppToken.mockResolvedValueOnce({ name: 'Example Guild', ruleset: { id: 2 } });
    await expect(foreverAdapter.findGuild?.('EU', 'example guild')).resolves.toEqual({
      name: 'Example Guild',
      rulesetSlug: 'normal',
    });
    expect(getWithAppToken).toHaveBeenCalledWith(
      'eu',
      '/data/wow/guild/example-guild',
      'profile-forever-eu',
    );
  });

  it('répond null pour une guilde inconnue (404)', async () => {
    getWithAppToken.mockRejectedValueOnce({ response: { status: 404 } });
    await expect(foreverAdapter.findGuild?.('EU', 'Exemple Guild')).resolves.toBeNull();
  });

  it('laisse remonter une panne de l’API', async () => {
    getWithAppToken.mockRejectedValueOnce({ response: { status: 503 } });
    await expect(foreverAdapter.findGuild?.('EU', 'Example Guild')).rejects.toMatchObject({
      response: { status: 503 },
    });
  });

  it('ne donne pas de ruleset quand il est absent du registre', async () => {
    getWithAppToken.mockResolvedValueOnce({ name: 'Example Guild', ruleset: { id: 9999 } });
    await expect(foreverAdapter.findGuild?.('EU', 'Example Guild')).resolves.toEqual({
      name: 'Example Guild',
      rulesetSlug: null,
    });
  });
});
