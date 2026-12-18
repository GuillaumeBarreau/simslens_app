import { clearAbsentSignups, markCharactersAbsent } from '../absence.signupSync';

const findAll = vi.fn();
const upsert = vi.fn();
const findByEventAndCharacter = vi.fn();
const removeSignup = vi.fn();

vi.mock('../../event/event.repository', () => ({
  default: { findAll: (...a: unknown[]) => findAll(...a) },
}));
vi.mock('../../signup/signup.repository', () => ({
  default: {
    upsert: (...a: unknown[]) => upsert(...a),
    findByEventAndCharacter: (...a: unknown[]) => findByEventAndCharacter(...a),
    remove: (...a: unknown[]) => removeSignup(...a),
  },
}));
vi.mock('../../../data', () => ({ prisma: {} }));

const window = {
  realmId: 3,
  startDate: new Date('2026-07-22'),
  endDate: new Date('2026-07-22'),
  characters: [
    { id: 10, name: 'Bob', rosterId: 5 },
    { id: 11, name: 'Alice', rosterId: null },
  ],
};

beforeEach(() => {
  findAll.mockReset().mockResolvedValue([{ id: 1 }, { id: 2 }]);
  upsert.mockReset().mockResolvedValue(undefined);
  findByEventAndCharacter.mockReset().mockResolvedValue({ status: 'ABSENT' });
  removeSignup.mockReset().mockResolvedValue(undefined);
});

describe('markCharactersAbsent', () => {
  it('marks every character on every event of the window', async () => {
    await markCharactersAbsent(window, null);
    expect(upsert).toHaveBeenCalledTimes(4);
  });

  it('carries the reason onto each signup', async () => {
    await markCharactersAbsent(window, 'congés');
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ absenceReason: 'congés' }));
  });

  it('does nothing when no event falls in the window', async () => {
    findAll.mockResolvedValueOnce([]);
    await markCharactersAbsent(window, null);
    expect(upsert).not.toHaveBeenCalled();
  });

  describe('on the night of a roster (SIMS-159)', () => {
    it('marks the characters of the roster absent, not the others', async () => {
      findAll.mockResolvedValueOnce([{ id: 1, rosterId: 5 }]);
      findByEventAndCharacter.mockResolvedValue(null);
      await markCharactersAbsent(window, null);
      expect(upsert).toHaveBeenCalledTimes(1);
      expect(upsert).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 1, characterId: 10, status: 'ABSENT' }),
      );
    });

    it('turns the answer of a character outside the roster into an absence', async () => {
      findAll.mockResolvedValueOnce([{ id: 1, rosterId: 7 }]);
      findByEventAndCharacter.mockImplementation((_eventId: number, characterId: number) =>
        Promise.resolve(characterId === 11 ? { status: 'PRESENT' } : null),
      );
      await markCharactersAbsent(window, 'congés');
      expect(upsert).toHaveBeenCalledTimes(1);
      expect(upsert).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 1, characterId: 11, status: 'ABSENT' }),
      );
    });

    it('marks every character absent on a night without roster', async () => {
      findAll.mockResolvedValueOnce([{ id: 1, rosterId: null }]);
      await markCharactersAbsent(window, null);
      expect(upsert).toHaveBeenCalledTimes(2);
    });
  });

  it('keeps going when one signup fails', async () => {
    upsert.mockRejectedValueOnce(new Error('conflit'));
    await expect(markCharactersAbsent(window, null)).resolves.toBeUndefined();
    expect(upsert).toHaveBeenCalledTimes(4);
  });
});

describe('clearAbsentSignups', () => {
  it('removes the signups it had posted', async () => {
    await clearAbsentSignups(window);
    expect(removeSignup).toHaveBeenCalledTimes(4);
  });

  it('leaves a signup the member changed himself', async () => {
    findByEventAndCharacter.mockResolvedValue({ status: 'PRESENT' });
    await clearAbsentSignups(window);
    expect(removeSignup).not.toHaveBeenCalled();
  });

  it('ignores a character without any signup', async () => {
    findByEventAndCharacter.mockResolvedValue(null);
    await clearAbsentSignups(window);
    expect(removeSignup).not.toHaveBeenCalled();
  });

  it('keeps going when one removal fails', async () => {
    removeSignup.mockRejectedValueOnce(new Error('verrou'));
    await expect(clearAbsentSignups(window)).resolves.toBeUndefined();
    expect(removeSignup).toHaveBeenCalledTimes(4);
  });

  it('does not sign anyone back in once the absence is lifted: players confirm themselves', async () => {
    findAll.mockResolvedValue([{ id: 1, rosterId: 5, defaultPresent: true }]);
    await clearAbsentSignups(window);
    expect(removeSignup).toHaveBeenCalledTimes(2);
    expect(upsert).not.toHaveBeenCalled();
  });
});
