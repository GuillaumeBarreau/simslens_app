import {
  addMemberSchema,
  copyPreviousWeekSchema,
  createGroupSchema,
  groupIdParam,
  listGroupsQuery,
  updateGroupSchema,
  updateMemberSchema,
} from '../raid_group.validation';

describe('createGroupSchema', () => {
  const valid = { realmId: 3, raidId: 7, weekStart: '2026-12-16' };

  it('converts weekStart to a date at midnight UTC', () => {
    const { error, value } = createGroupSchema.validate(valid);
    expect(error).toBeUndefined();
    expect(value.weekStart).toEqual(new Date('2026-12-16T00:00:00.000Z'));
  });

  it('trims the optional name', () => {
    expect(createGroupSchema.validate({ ...valid, name: '  Roster A ' }).value.name).toBe(
      'Roster A',
    );
  });

  it.each([
    ['a missing raid', { realmId: 3, weekStart: '2026-12-16' }],
    ['a missing week', { realmId: 3, raidId: 7 }],
    ['a date that does not exist', { ...valid, weekStart: '2026-02-30' }],
    ['a full ISO timestamp', { ...valid, weekStart: '2026-12-16T00:00:00.000Z' }],
    ['a blank name', { ...valid, name: '   ' }],
    ['a name over 60 characters', { ...valid, name: 'x'.repeat(61) }],
  ])('refuses %s', (_label: string, body: Record<string, unknown>) => {
    expect(createGroupSchema.validate(body).error).toBeDefined();
  });
});

describe('listGroupsQuery', () => {
  it('requires the realm and the week, the raid being optional', () => {
    expect(
      listGroupsQuery.validate({ realmId: '3', weekStart: '2026-12-16' }).error,
    ).toBeUndefined();
    expect(
      listGroupsQuery.validate({ realmId: '3', weekStart: '2026-12-16', raidId: '7' }).value.raidId,
    ).toBe(7);
    expect(listGroupsQuery.validate({ realmId: '3' }).error).toBeDefined();
    expect(listGroupsQuery.validate({ weekStart: '2026-12-16' }).error).toBeDefined();
  });
});

describe('updateGroupSchema', () => {
  it('requires at least one field', () => {
    expect(updateGroupSchema.validate({}).error).toBeDefined();
    expect(updateGroupSchema.validate({ note: '' }).error).toBeUndefined();
  });
});

describe('member schemas', () => {
  it('defaults to a plain assignment, never a move', () => {
    const { value } = addMemberSchema.validate({ userId: 'u1', role: 'TANK' });
    expect(value).toEqual({ userId: 'u1', role: 'TANK', move: false });
  });

  it('normalises the role to upper case', () => {
    expect(addMemberSchema.validate({ userId: 'u1', role: 'healer' }).value.role).toBe('HEALER');
    expect(updateMemberSchema.validate({ role: 'dps' }).value.role).toBe('DPS');
  });

  it.each([
    ['an unknown role', { userId: 'u1', role: 'MELEE' }],
    ['a missing role', { userId: 'u1' }],
    ['a missing user', { role: 'TANK' }],
    ['a move flag that is not a boolean', { userId: 'u1', role: 'TANK', move: 'maybe' }],
  ])('refuses %s', (_label: string, body: Record<string, unknown>) => {
    expect(addMemberSchema.validate(body).error).toBeDefined();
  });
});

describe('copyPreviousWeekSchema', () => {
  it('requires the realm, the raid and the week to fill', () => {
    const { value, error } = copyPreviousWeekSchema.validate({
      realmId: 3,
      raidId: 10,
      weekStart: '2026-12-23',
    });
    expect(error).toBeUndefined();
    expect(value.weekStart).toEqual(new Date('2026-12-23T00:00:00.000Z'));

    expect(copyPreviousWeekSchema.validate({ realmId: 3, raidId: 10 }).error).toBeDefined();
    expect(
      copyPreviousWeekSchema.validate({ realmId: 3, weekStart: '2026-12-23' }).error,
    ).toBeDefined();
  });
});

describe('groupIdParam', () => {
  it('reads digits only, like checkPermission', () => {
    expect(groupIdParam.validate({ id: '12' }).value.id).toBe(12);
    expect(groupIdParam.validate({ id: '1e1' }).error).toBeDefined();
  });
});
