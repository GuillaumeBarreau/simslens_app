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
const findMemberUserIds = vi.fn();
vi.mock('../../raid_group/raid_group.repository', () => ({
  default: { findMemberUserIds: (...a: unknown[]) => findMemberUserIds(...a) },
}));
const enrollGroupMembers = vi.fn();
vi.mock('../../raid_group/usecases/groupEvents', () => ({
  enrollGroupMembers: (...a: unknown[]) => enrollGroupMembers(...a),
}));
vi.mock('../../../data', () => ({ prisma: {} }));

const window = {
  realmId: 3,
  startDate: new Date('2026-07-22'),
  endDate: new Date('2026-07-22'),
  characters: [
    { id: 10, name: 'Bob' },
    { id: 11, name: 'Alice' },
  ],
};

beforeEach(() => {
  findAll.mockReset().mockResolvedValue([{ id: 1 }, { id: 2 }]);
  upsert.mockReset().mockResolvedValue(undefined);
  findMemberUserIds.mockReset().mockResolvedValue(['u1']);
  findByEventAndCharacter.mockReset().mockResolvedValue({ status: 'ABSENT' });
  removeSignup.mockReset().mockResolvedValue(undefined);
  enrollGroupMembers.mockReset().mockResolvedValue(1);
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

  it('skips a night of a raid group the absent member is not part of', async () => {
    findAll.mockResolvedValueOnce([{ id: 1, raidGroupId: 5 }, { id: 2 }]);
    findMemberUserIds.mockResolvedValueOnce(['u7', 'u8']);
    findByEventAndCharacter.mockResolvedValue(null);
    await markCharactersAbsent({ ...window, userId: 'u1' }, null);
    expect(findMemberUserIds).toHaveBeenCalledWith(5);
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(upsert).not.toHaveBeenCalledWith(expect.objectContaining({ eventId: 1 }));
  });

  it('turns the answer of a candidate into an absence, on the character that answered', async () => {
    findAll.mockResolvedValueOnce([{ id: 1, raidGroupId: 5 }]);
    findMemberUserIds.mockResolvedValueOnce(['u7', 'u8']);
    findByEventAndCharacter.mockImplementation((_eventId: number, characterId: number) =>
      Promise.resolve(characterId === 10 ? { status: 'PRESENT' } : null),
    );
    await markCharactersAbsent({ ...window, userId: 'u1' }, 'congés');
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: 1, characterId: 10, status: 'ABSENT' }),
    );
  });

  it('marks a member of the raid group absent on its reserved night', async () => {
    findAll.mockResolvedValueOnce([{ id: 1, raidGroupId: 5 }]);
    await markCharactersAbsent({ ...window, userId: 'u1' }, null);
    expect(upsert).toHaveBeenCalledTimes(2);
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

  describe('on a night reserved for a raid group', () => {
    const upcoming = new Date(Date.now() + 86_400_000);
    const groupNight = { id: 1, raidGroupId: 5, startTime: upcoming };

    beforeEach(() => {
      findAll.mockResolvedValue([groupNight]);
    });

    it('signs the member back in as present once the absence is lifted', async () => {
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(removeSignup).toHaveBeenCalledTimes(2);
      expect(enrollGroupMembers).toHaveBeenCalledTimes(1);
      expect(enrollGroupMembers).toHaveBeenCalledWith(1, 5, 'u1');
    });

    it('re-enrolls after the absent signups are gone', async () => {
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(removeSignup.mock.invocationCallOrder[1]).toBeLessThan(
        enrollGroupMembers.mock.invocationCallOrder[0],
      );
    });

    it('leaves alone a member who changed the signup himself', async () => {
      findByEventAndCharacter.mockResolvedValue({ status: 'LATE' });
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(enrollGroupMembers).not.toHaveBeenCalled();
    });

    it('does not enroll someone who is not in the group', async () => {
      findMemberUserIds.mockResolvedValue(['u7']);
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(enrollGroupMembers).not.toHaveBeenCalled();
    });

    it('does not rewrite a night that already started', async () => {
      findAll.mockResolvedValue([{ ...groupNight, startTime: new Date(Date.now() - 3_600_000) }]);
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(removeSignup).toHaveBeenCalledTimes(2);
      expect(enrollGroupMembers).not.toHaveBeenCalled();
    });

    it('does not enroll anyone on a night open to all', async () => {
      findAll.mockResolvedValue([{ id: 2, startTime: upcoming }]);
      await clearAbsentSignups({ ...window, userId: 'u1' });
      expect(enrollGroupMembers).not.toHaveBeenCalled();
    });

    it('still lifts the absence when the re-enrolment fails', async () => {
      enrollGroupMembers.mockRejectedValueOnce(new Error('verrou'));
      await expect(clearAbsentSignups({ ...window, userId: 'u1' })).resolves.toBeUndefined();
    });
  });
});
