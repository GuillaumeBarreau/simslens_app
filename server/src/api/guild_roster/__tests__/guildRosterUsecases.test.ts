// Sous-rosters de la guilde (SIMS-159) : gestion et assignation des personnages.

import {
  CharacterOutsideRealmError,
  GuildRosterNameTakenError,
  GuildRosterNotFoundError,
  GuildRosterOrderMismatchError,
} from '../guild_roster.errors';
import {
  assignCharacters,
  createRoster,
  deleteRoster,
  listRosters,
  renameRoster,
  reorderRosters,
} from '../usecases';

const repo = {
  listRosters: vi.fn(),
  findRoster: vi.fn(),
  createRoster: vi.fn(),
  renameRoster: vi.fn(),
  deleteRoster: vi.fn(),
  reorderRosters: vi.fn(),
  findCharacterIdsInRealm: vi.fn(),
  assignCharacters: vi.fn(),
};

vi.mock('../guild_roster.repository', () => ({
  default: new Proxy(
    {},
    {
      get:
        (_target, name: string) =>
        (...args: unknown[]) =>
          repo[name as keyof typeof repo](...args),
    },
  ),
}));

const REALM = 3;
const ROSTER_1 = { id: 11, realmId: REALM, name: 'Roster 1', position: 0 };
const ROSTER_2 = { id: 12, realmId: REALM, name: 'Roster 2', position: 1 };
const uniqueViolation = Object.assign(new Error('unique'), { code: 'P2002' });

beforeEach(() => {
  for (const fn of Object.values(repo)) fn.mockReset();
  repo.listRosters.mockResolvedValue([
    { ...ROSTER_1, characterCount: 3 },
    { ...ROSTER_2, characterCount: 0 },
  ]);
  repo.findRoster.mockImplementation(async (id: number) =>
    id === ROSTER_1.id ? ROSTER_1 : id === ROSTER_2.id ? ROSTER_2 : null,
  );
});

describe('listRosters', () => {
  it("lists the guild's rosters", async () => {
    await expect(listRosters(REALM)).resolves.toHaveLength(2);
    expect(repo.listRosters).toHaveBeenCalledWith(REALM);
  });
});

describe('createRoster', () => {
  it('creates a roster in the guild', async () => {
    repo.createRoster.mockResolvedValueOnce(ROSTER_2);
    await expect(createRoster(REALM, 'Roster 2')).resolves.toEqual(ROSTER_2);
    expect(repo.createRoster).toHaveBeenCalledWith(REALM, 'Roster 2');
  });

  it('refuses a name already taken in the guild, with a 409', async () => {
    repo.createRoster.mockRejectedValueOnce(uniqueViolation);
    await expect(createRoster(REALM, 'Roster 1')).rejects.toBeInstanceOf(GuildRosterNameTakenError);
  });

  it('lets any other error through', async () => {
    const down = new Error('db down');
    repo.createRoster.mockRejectedValueOnce(down);
    await expect(createRoster(REALM, 'Roster 3')).rejects.toBe(down);
  });
});

describe('renameRoster', () => {
  it('renames a roster of the guild', async () => {
    repo.renameRoster.mockResolvedValueOnce({ ...ROSTER_1, name: 'Main' });
    await expect(renameRoster(ROSTER_1.id, REALM, 'Main')).resolves.toMatchObject({
      name: 'Main',
    });
  });

  it('answers 404 for the roster of another guild, without writing', async () => {
    await expect(renameRoster(ROSTER_1.id, 99, 'Main')).rejects.toBeInstanceOf(
      GuildRosterNotFoundError,
    );
    expect(repo.renameRoster).not.toHaveBeenCalled();
  });

  it('refuses a name already taken', async () => {
    repo.renameRoster.mockRejectedValueOnce(uniqueViolation);
    await expect(renameRoster(ROSTER_1.id, REALM, 'Roster 2')).rejects.toBeInstanceOf(
      GuildRosterNameTakenError,
    );
  });
});

describe('deleteRoster', () => {
  it('deletes a roster of the guild', async () => {
    await deleteRoster(ROSTER_2.id, REALM);
    expect(repo.deleteRoster).toHaveBeenCalledWith(ROSTER_2.id);
  });

  it('answers 404 for an unknown roster', async () => {
    await expect(deleteRoster(999, REALM)).rejects.toBeInstanceOf(GuildRosterNotFoundError);
    expect(repo.deleteRoster).not.toHaveBeenCalled();
  });
});

describe('reorderRosters', () => {
  it('stores the new order of every roster of the guild', async () => {
    await reorderRosters(REALM, [ROSTER_2.id, ROSTER_1.id]);
    expect(repo.reorderRosters).toHaveBeenCalledWith([ROSTER_2.id, ROSTER_1.id]);
  });

  it.each([
    ['an incomplete list', [ROSTER_2.id]],
    ['a roster of another guild', [ROSTER_1.id, 99]],
  ])('refuses %s', async (_label, ids) => {
    await expect(reorderRosters(REALM, ids)).rejects.toBeInstanceOf(GuildRosterOrderMismatchError);
    expect(repo.reorderRosters).not.toHaveBeenCalled();
  });
});

describe('assignCharacters', () => {
  it('places characters of the guild in a roster', async () => {
    repo.findCharacterIdsInRealm.mockResolvedValueOnce([1, 2]);
    repo.assignCharacters.mockResolvedValueOnce(2);

    await expect(assignCharacters(REALM, [1, 2], ROSTER_1.id)).resolves.toEqual({ assigned: 2 });
    expect(repo.assignCharacters).toHaveBeenCalledWith(REALM, [1, 2], ROSTER_1.id);
  });

  it('takes characters out of their roster with null', async () => {
    repo.findCharacterIdsInRealm.mockResolvedValueOnce([1]);
    repo.assignCharacters.mockResolvedValueOnce(1);

    await assignCharacters(REALM, [1], null);
    expect(repo.findRoster).not.toHaveBeenCalled();
    expect(repo.assignCharacters).toHaveBeenCalledWith(REALM, [1], null);
  });

  it('refuses the roster of another guild', async () => {
    await expect(assignCharacters(99, [1], ROSTER_1.id)).rejects.toBeInstanceOf(
      GuildRosterNotFoundError,
    );
    expect(repo.assignCharacters).not.toHaveBeenCalled();
  });

  it('writes nothing when a character is outside the guild', async () => {
    repo.findCharacterIdsInRealm.mockResolvedValueOnce([1]);

    const error = await assignCharacters(REALM, [1, 7], ROSTER_1.id).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CharacterOutsideRealmError);
    expect(error).toMatchObject({ statusCode: 400, code: 'character_outside_realm' });
    expect(repo.assignCharacters).not.toHaveBeenCalled();
  });
});
