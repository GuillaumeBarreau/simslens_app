// Un personnage retiré du roster (archivé) peut y être ajouté de nouveau
// (SIMS-152) : l'ajout manuel le restaure au lieu de répondre 409.

import { CharacterAlreadyExistsError } from '../character.errors';
import { createCharacter } from '../usecases/createCharacter';

const getRealmScope = vi.fn();
const findCharacterById = vi.fn();
const updateCharacterById = vi.fn();
const findCharacterIdByNameAndRealm = vi.fn();
const findClassWithSpecializations = vi.fn();
const createCharacterRow = vi.fn();
const getCharacterEnrichedData = vi.fn();

vi.mock('../character.repository', () => ({
  default: {
    getRealmScope: (...a: unknown[]) => getRealmScope(...a),
    findCharacterById: (...a: unknown[]) => findCharacterById(...a),
    updateCharacterById: (...a: unknown[]) => updateCharacterById(...a),
    findCharacterIdByNameAndRealm: (...a: unknown[]) => findCharacterIdByNameAndRealm(...a),
    findClassWithSpecializations: (...a: unknown[]) => findClassWithSpecializations(...a),
    createCharacter: (...a: unknown[]) => createCharacterRow(...a),
  },
}));
vi.mock('../../../integrations/blizzard/api', () => ({
  getCharacterEnrichedData: (...a: unknown[]) => getCharacterEnrichedData(...a),
}));

const SHAMAN = {
  id: 7,
  name: 'shaman',
  specializations: [
    { id: 262, name: 'Elemental', classId: 7, role: 'ranged' },
    { id: 263, name: 'Enhancement', classId: 7, role: 'melee' },
    { id: 264, name: 'Restoration', classId: 7, role: 'healer' },
  ],
};

const GUILD = 3;
const input = {
  name: 'Kwe',
  class: 'Shaman',
  realm: 'hyjal',
  region: 'EU',
  spec: 'Restoration',
};

beforeEach(() => {
  for (const fn of [
    getRealmScope,
    findCharacterById,
    updateCharacterById,
    findCharacterIdByNameAndRealm,
    findClassWithSpecializations,
    createCharacterRow,
    getCharacterEnrichedData,
  ]) {
    fn.mockReset();
  }
  getRealmScope.mockResolvedValue({ gameVersion: 'retail', server: 'hyjal', region: 'EU' });
  findClassWithSpecializations.mockImplementation(async (name: string) =>
    name === 'shaman' ? SHAMAN : null,
  );
  updateCharacterById.mockResolvedValue({ changes: 1 });
  findCharacterById.mockResolvedValue({ id: 12, name: 'Kwe', realmId: GUILD, archived: 0 });
});

describe('createCharacter — personnage déjà connu (SIMS-152)', () => {
  it('restores a character removed from this guild, with the new spec', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValueOnce({ id: 12, realmId: null, archived: 1 });

    const result = await createCharacter(input, GUILD);

    expect(updateCharacterById).toHaveBeenCalledWith(12, {
      realmId: GUILD,
      archived: 0,
      archivedAt: null,
      class: 'shaman',
      spec: 'Restoration',
      specializationId: 264,
    });
    expect(createCharacterRow).not.toHaveBeenCalled();
    expect(getCharacterEnrichedData).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: 12, realmId: GUILD, archived: 0 });
    expect(result.message).toMatch(/réintégré/);
  });

  it('restores a character archived while still pointing to this guild', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValueOnce({ id: 12, realmId: GUILD, archived: 1 });
    await createCharacter(input, GUILD);
    expect(updateCharacterById).toHaveBeenCalledWith(
      12,
      expect.objectContaining({ realmId: GUILD, archived: 0, archivedAt: null }),
    );
  });

  it('attaches a known character without guild', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValueOnce({ id: 12, realmId: null, archived: 0 });
    await createCharacter(input, GUILD);
    expect(updateCharacterById).toHaveBeenCalledWith(
      12,
      expect.objectContaining({ realmId: GUILD, archived: 0 }),
    );
  });

  it('writes the Discord tag given by the officer, never an empty one', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValue({ id: 12, realmId: null, archived: 1 });

    await createCharacter({ ...input, discordTag: 'kwe' }, GUILD);
    expect(updateCharacterById).toHaveBeenLastCalledWith(
      12,
      expect.objectContaining({ discordTag: 'kwe' }),
    );

    await createCharacter({ ...input, discordTag: '' }, GUILD);
    expect(updateCharacterById.mock.lastCall?.[1]).not.toHaveProperty('discordTag');
  });

  it('still refuses a character active in this guild', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValueOnce({ id: 12, realmId: GUILD, archived: 0 });
    await expect(createCharacter(input, GUILD)).rejects.toBeInstanceOf(CharacterAlreadyExistsError);
    expect(updateCharacterById).not.toHaveBeenCalled();
  });

  it('never takes a character from another guild, even archived there', async () => {
    findCharacterIdByNameAndRealm
      .mockResolvedValueOnce({ id: 12, realmId: 9, archived: 0 })
      .mockResolvedValueOnce({ id: 12, realmId: 9, archived: 1 });

    for (let i = 0; i < 2; i++) {
      await expect(createCharacter(input, GUILD)).rejects.toMatchObject({ statusCode: 409 });
    }
    expect(updateCharacterById).not.toHaveBeenCalled();
  });

  it('refuses without a checked guild', async () => {
    findCharacterIdByNameAndRealm.mockResolvedValueOnce({ id: 12, realmId: null, archived: 1 });
    await expect(createCharacter(input)).rejects.toMatchObject({ statusCode: 409 });
    expect(updateCharacterById).not.toHaveBeenCalled();
  });
});
