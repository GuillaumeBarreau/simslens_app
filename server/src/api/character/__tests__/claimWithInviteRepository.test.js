// Transaction de revendication par code d'invitation (WoW Forever) : le code
// est revérifié et consommé dans la transaction ; un personnage lié à un autre
// compte n'est jamais repris.

import { describe, expect, it, vi } from 'vitest';

const { prisma } = require('../../../data');
const repo = require('../character.repository');

const REALM = { id: 9, gameVersion: 'forever', server: 'rp', region: 'EU', guildName: 'Nocturne' };
const CHARACTER = {
  name: 'Thalia',
  surname: 'Brightwind',
  class: 'druid',
  spec: 'Restoration',
  specializationId: 503,
};

function fakeTx(overrides = {}) {
  return {
    realm_invite_codes: {
      findUnique: vi.fn().mockResolvedValue({ id: 1, maxUses: 5, expiresAt: null, realm: REALM }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    realm_user_guests: { findFirst: vi.fn().mockResolvedValue(null) },
    realm_owners: { findUnique: vi.fn().mockResolvedValue(null) },
    characters: {
      findFirst: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({ id: 12 }),
    },
    ...overrides,
  };
}

function run(tx, input = {}) {
  vi.spyOn(prisma, '$transaction').mockImplementation((fn) => fn(tx));
  return repo.claimCharacterWithInviteCode({
    code: 'CODE',
    userId: 'user-1',
    expectedGameVersion: 'forever',
    character: CHARACTER,
    ...input,
  });
}

afterEach(() => vi.restoreAllMocks());

describe('claimCharacterWithInviteCode', () => {
  it('creates the character in the guild scope, pending, and consumes the code', async () => {
    const tx = fakeTx();

    await expect(run(tx)).resolves.toMatchObject({
      status: 'created',
      characterId: 12,
      characterStatus: 'pending',
    });
    expect(tx.realm_invite_codes.updateMany).toHaveBeenCalled();
    expect(tx.characters.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          gameVersion: 'forever',
          realm: 'rp',
          region: 'EU',
          realmId: 9,
          userId: 'user-1',
          status: 'pending',
        }),
      }),
    );
  });

  it('approves directly the claim of a guild owner', async () => {
    const tx = fakeTx();
    tx.realm_owners.findUnique.mockResolvedValue({ role: 'owner' });

    await expect(run(tx)).resolves.toMatchObject({ characterStatus: 'approved' });
  });

  it('never takes over a character linked to another account', async () => {
    const tx = fakeTx();
    tx.characters.findFirst.mockResolvedValue({ id: 5, userId: 'someone-else', realmId: 9 });

    await expect(run(tx)).resolves.toEqual({ status: 'already_claimed', realm: REALM });
    expect(tx.characters.update).not.toHaveBeenCalled();
    expect(tx.realm_invite_codes.updateMany).not.toHaveBeenCalled();
  });

  it('links an unclaimed roster character of the guild', async () => {
    const tx = fakeTx();
    tx.characters.findFirst.mockResolvedValue({ id: 5, userId: null, realmId: 9 });

    await expect(run(tx)).resolves.toMatchObject({ status: 'linked', characterId: 5 });
    expect(tx.characters.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { userId: 'user-1', realmId: 9 },
    });
  });

  it('refuses a code of a guild of another game version', async () => {
    const tx = fakeTx();
    tx.realm_invite_codes.findUnique.mockResolvedValue({
      id: 1,
      maxUses: 5,
      realm: { ...REALM, gameVersion: 'retail' },
    });

    await expect(run(tx)).resolves.toEqual({ status: 'wrong_version' });
    expect(tx.characters.create).not.toHaveBeenCalled();
  });

  it('refuses an expired or exhausted code', async () => {
    const expired = fakeTx();
    expired.realm_invite_codes.findUnique.mockResolvedValue({
      id: 1,
      maxUses: 5,
      expiresAt: new Date('2020-01-01'),
      realm: REALM,
    });
    await expect(run(expired)).resolves.toEqual({ status: 'expired' });

    const exhausted = fakeTx();
    exhausted.realm_invite_codes.updateMany.mockResolvedValue({ count: 0 });
    await expect(run(exhausted)).resolves.toEqual({ status: 'max_uses_reached' });
    expect(exhausted.characters.create).not.toHaveBeenCalled();
  });

  it('keeps a guest a guest', async () => {
    const tx = fakeTx();
    tx.realm_user_guests.findFirst.mockResolvedValue({ id: 3 });

    await expect(run(tx)).resolves.toMatchObject({ status: 'already_guest' });
    expect(tx.characters.create).not.toHaveBeenCalled();
  });
});
