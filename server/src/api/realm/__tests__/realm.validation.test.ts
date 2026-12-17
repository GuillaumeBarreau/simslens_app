import { REALM_OWNER_ROLES } from '../realm.constants';
import {
  addCharacterSchema,
  addOwnerSchema,
  checkRealmQuery,
  createRealmSchema,
  realmIdParam,
  realmOwnerParam,
  updateOwnerRoleSchema,
  updateSettingsSchema,
} from '../realm.validation';

describe('realmIdParam', () => {
  it('coerces a numeric string id', () => {
    expect(realmIdParam.validate({ id: '42' }).value.id).toBe(42);
  });

  it('rejects a non-numeric id', () => {
    expect(realmIdParam.validate({ id: 'abc' }).error).toBeDefined();
  });

  it('tolerates the realmId copy made by the route middleware', () => {
    expect(realmIdParam.validate({ id: '42', realmId: '42' }).error).toBeUndefined();
  });
});

describe('realmOwnerParam', () => {
  it('requires both the realm id and the owner id', () => {
    expect(realmOwnerParam.validate({ id: 1, ownerId: 'u1' }).error).toBeUndefined();
    expect(realmOwnerParam.validate({ id: 1 }).error).toBeDefined();
  });
});

describe('createRealmSchema', () => {
  const valid = { name: 'Nocturne', server: 'Hyjal', region: 'EU' };

  it('accepts a well-formed realm', () => {
    expect(createRealmSchema.validate(valid).error).toBeUndefined();
  });

  it('rejects an unsupported region', () => {
    expect(createRealmSchema.validate({ ...valid, region: 'FR' }).error).toBeDefined();
  });

  it('rejects a name shorter than two characters', () => {
    expect(createRealmSchema.validate({ ...valid, name: 'N' }).error).toBeDefined();
  });

  it('trims the name', () => {
    expect(createRealmSchema.validate({ ...valid, name: '  Nocturne ' }).value.name).toBe(
      'Nocturne',
    );
  });

  it('defaults to Retail', () => {
    expect(createRealmSchema.validate(valid).value.gameVersion).toBe('retail');
  });

  it('keeps the Retail regions unchanged', () => {
    expect(createRealmSchema.validate({ ...valid, region: 'US' }).error).toBeUndefined();
    expect(createRealmSchema.validate({ ...valid, region: 'NA' }).error).toBeDefined();
  });

  it('accepts the Forever regions only for a Forever guild', () => {
    const forever = { ...valid, server: 'rp', gameVersion: 'forever' };
    expect(createRealmSchema.validate({ ...forever, region: 'NA' }).error).toBeUndefined();
    expect(createRealmSchema.validate({ ...forever, region: 'US' }).error).toBeDefined();
    expect(createRealmSchema.validate({ ...forever, region: 'CN' }).error).toBeDefined();
  });

  it('rejects an unknown game version', () => {
    expect(createRealmSchema.validate({ ...valid, gameVersion: 'classic' }).error).toBeDefined();
  });
});

describe('checkRealmQuery', () => {
  it('defaults to Retail and accepts forever', () => {
    expect(checkRealmQuery.validate({}).value.gameVersion).toBe('retail');
    expect(checkRealmQuery.validate({ gameVersion: 'forever' }).value.gameVersion).toBe('forever');
    expect(checkRealmQuery.validate({ gameVersion: 'x' }).error).toBeDefined();
  });
});

describe('addCharacterSchema', () => {
  it('keeps the historical message when characterId is missing', () => {
    expect(addCharacterSchema.validate({}).error!.message).toBe('characterId is required');
  });
});

describe('addOwnerSchema', () => {
  it.each(REALM_OWNER_ROLES)('accepts the %s role', (role: string) => {
    expect(addOwnerSchema.validate({ ownerId: 'u1', role }).error).toBeUndefined();
  });

  it('rejects a role outside the documented set', () => {
    expect(addOwnerSchema.validate({ ownerId: 'u1', role: 'member' }).error).toBeDefined();
  });

  it('keeps the historical message when a field is missing', () => {
    expect(addOwnerSchema.validate({ ownerId: 'u1' }).error!.message).toBe(
      'ownerId and role are required',
    );
  });
});

describe('updateSettingsSchema', () => {
  it('keeps the editable settings, converting numeric strings', () => {
    const { error, value } = updateSettingsSchema.validate({
      discordGuildId: '123456789012345678',
      discordRaidCategoryId: null,
      signupLockHours: '24',
      signupReminderHours: 2,
      confirmReminderHours: 0,
    });
    expect(error).toBeUndefined();
    expect(value).toEqual({
      discordGuildId: '123456789012345678',
      discordRaidCategoryId: null,
      signupLockHours: 24,
      signupReminderHours: 2,
      confirmReminderHours: 0,
    });
  });

  it('accepts an empty Discord id, which removes it', () => {
    expect(updateSettingsSchema.validate({ discordGuildId: '' }).error).toBeUndefined();
  });

  it.each([-1, 1.5, 721, 'abc'])('rejects %s hours', (value) => {
    expect(updateSettingsSchema.validate({ signupLockHours: value }).error).toBeDefined();
  });

  it('strips keys that are not settings', () => {
    const { value } = updateSettingsSchema.validate(
      { id: 9, guildName: 'Other', signupLockHours: 12 },
      { stripUnknown: true },
    );
    expect(value).toEqual({ signupLockHours: 12 });
  });

  it('keeps the trimmed time zone (SIMS-204)', () => {
    const { error, value } = updateSettingsSchema.validate({ timezone: ' America/New_York ' });
    expect(error).toBeUndefined();
    expect(value).toEqual({ timezone: 'America/New_York' });
  });

  it.each(['', 'x'.repeat(65), 42])('rejects the time zone %s', (timezone) => {
    expect(updateSettingsSchema.validate({ timezone }).error).toBeDefined();
  });

  it('accepts the wishlist lock (SIMS-149)', () => {
    const { error, value } = updateSettingsSchema.validate({ wishlistLocked: true });
    expect(error).toBeUndefined();
    expect(value).toEqual({ wishlistLocked: true });
  });

  it.each(['yes', 1, null])('rejects the wishlist lock %s', (wishlistLocked) => {
    expect(updateSettingsSchema.validate({ wishlistLocked }).error).toBeDefined();
  });
});

describe('updateOwnerRoleSchema', () => {
  it('requires a role', () => {
    expect(updateOwnerRoleSchema.validate({}).error!.message).toBe('role is required');
  });

  it('rejects an unknown role', () => {
    expect(updateOwnerRoleSchema.validate({ role: 'guest' }).error).toBeDefined();
  });
});
