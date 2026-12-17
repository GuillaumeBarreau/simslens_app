// Droits des rôles propres à une guilde (SIMS-150).

import { Permission } from '../../../shared/config/permissions/permissions';
import { defaultPermissions } from '../../../shared/realmRolePermissions';
import {
  realmIdParam,
  roleParams,
  updateRolePermissionsBody,
} from '../realm_permissions.validation';
import { getRealmPermissions, resetRolePermissions, updateRolePermissions } from '../usecases';

const findRoleOverrides = vi.fn();
const findRealmOverrides = vi.fn();
const replaceRoleOverrides = vi.fn();

vi.mock('../realm_permissions.repository', () => ({
  default: {
    findRoleOverrides: (...a: unknown[]) => findRoleOverrides(...a),
    findRealmOverrides: (...a: unknown[]) => findRealmOverrides(...a),
    replaceRoleOverrides: (...a: unknown[]) => replaceRoleOverrides(...a),
  },
}));

beforeEach(() => {
  findRoleOverrides.mockReset().mockResolvedValue([]);
  findRealmOverrides.mockReset().mockResolvedValue([]);
  replaceRoleOverrides.mockReset().mockResolvedValue(undefined);
});

describe('getRealmPermissions', () => {
  it('gives the default permissions of every role without guild settings', async () => {
    const matrix = await getRealmPermissions({ realmId: 3, checkedRealmId: 3 });

    expect(matrix.roles.map((r) => r.role)).toEqual(['admin', 'moderator', 'member', 'guest']);
    for (const entry of matrix.roles) {
      expect(entry.permissions).toEqual(defaultPermissions(entry.role));
      expect(entry.customized).toEqual([]);
    }
    expect(matrix.lockedPermissions).toEqual([Permission.DELETE_REALM, Permission.MANAGE_REALM]);
  });

  it('applies the settings of each role to that role only', async () => {
    findRealmOverrides.mockResolvedValue([
      { role: 'member', permission: Permission.ASSIGN_LOOT, granted: true },
      { role: 'moderator', permission: Permission.DELETE_LOOT, granted: false },
    ]);
    const { roles } = await getRealmPermissions({ realmId: 3, checkedRealmId: 3 });
    const byRole = Object.fromEntries(roles.map((r) => [r.role, r]));

    expect(byRole.member.permissions[Permission.ASSIGN_LOOT]).toBe(true);
    expect(byRole.member.customized).toEqual([Permission.ASSIGN_LOOT]);
    expect(byRole.moderator.permissions[Permission.DELETE_LOOT]).toBe(false);
    expect(byRole.guest.permissions[Permission.ASSIGN_LOOT]).toBe(false);
  });

  it('refuses a realm other than the one checkPermission checked', async () => {
    await expect(getRealmPermissions({ realmId: 4, checkedRealmId: 3 })).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(findRealmOverrides).not.toHaveBeenCalled();
  });
});

describe('updateRolePermissions', () => {
  const update = (permissions: Record<string, boolean>, role = 'member' as const) =>
    updateRolePermissions({ realmId: 3, checkedRealmId: 3, role, permissions });

  it('stores a change from the default', async () => {
    const entry = await update({ [Permission.ASSIGN_LOOT]: true });

    expect(replaceRoleOverrides).toHaveBeenCalledWith(3, 'member', [
      { permission: Permission.ASSIGN_LOOT, granted: true },
    ]);
    expect(entry.permissions[Permission.ASSIGN_LOOT]).toBe(true);
    expect(entry.customized).toEqual([Permission.ASSIGN_LOOT]);
  });

  it('keeps the other settings of the role', async () => {
    findRoleOverrides.mockResolvedValue([{ permission: Permission.EDIT_LOOT, granted: true }]);
    await update({ [Permission.ASSIGN_LOOT]: true });

    expect(replaceRoleOverrides.mock.calls[0][2]).toEqual(
      expect.arrayContaining([
        { permission: Permission.EDIT_LOOT, granted: true },
        { permission: Permission.ASSIGN_LOOT, granted: true },
      ]),
    );
  });

  it('forgets a setting set back to its default, so only changes are stored', async () => {
    findRoleOverrides.mockResolvedValue([{ permission: Permission.ASSIGN_LOOT, granted: true }]);
    const entry = await update({ [Permission.ASSIGN_LOOT]: false });

    expect(replaceRoleOverrides).toHaveBeenCalledWith(3, 'member', []);
    expect(entry.customized).toEqual([]);
  });

  it('lets a guild give the instance management to its admins', async () => {
    const entry = await update({ [Permission.MANAGE_INSTANCE]: true }, 'admin' as never);
    expect(entry.permissions[Permission.MANAGE_INSTANCE]).toBe(true);
  });

  it.each([Permission.MANAGE_REALM, Permission.DELETE_REALM])(
    'refuses to change the locked permission %s',
    async (permission) => {
      await expect(update({ [permission]: true })).rejects.toMatchObject({
        statusCode: 400,
        code: 'locked_permission',
      });
      expect(replaceRoleOverrides).not.toHaveBeenCalled();
    },
  );

  it('refuses an unknown permission, and stores nothing', async () => {
    await expect(update({ [Permission.ASSIGN_LOOT]: true, fly: true })).rejects.toMatchObject({
      statusCode: 400,
      code: 'unknown_permission',
    });
    expect(replaceRoleOverrides).not.toHaveBeenCalled();
  });

  it('refuses a realm other than the one checkPermission checked', async () => {
    await expect(
      updateRolePermissions({
        realmId: 4,
        checkedRealmId: 3,
        role: 'member',
        permissions: { [Permission.ASSIGN_LOOT]: true },
      }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(replaceRoleOverrides).not.toHaveBeenCalled();
  });
});

describe('resetRolePermissions', () => {
  it('gives the role back its default permissions', async () => {
    const entry = await resetRolePermissions({ realmId: 3, checkedRealmId: 3, role: 'guest' });

    expect(replaceRoleOverrides).toHaveBeenCalledWith(3, 'guest', []);
    expect(entry.permissions).toEqual(defaultPermissions('guest'));
  });

  it('refuses a realm other than the one checkPermission checked', async () => {
    await expect(
      resetRolePermissions({ realmId: 4, checkedRealmId: 3, role: 'guest' }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('validation', () => {
  it('reads the realm id strictly', () => {
    expect(realmIdParam.validate({ realmId: '1e1' }).error).toBeDefined();
    expect(realmIdParam.validate({ realmId: '3' }).value).toEqual({ realmId: 3 });
  });

  it('accepts the configurable roles only, owner included in admin', () => {
    for (const role of ['admin', 'moderator', 'member', 'guest']) {
      expect(roleParams.validate({ realmId: '3', role }).error).toBeUndefined();
    }
    expect(roleParams.validate({ realmId: '3', role: 'owner' }).error).toBeDefined();
  });

  it('wants at least one permission, as a strict boolean', () => {
    expect(updateRolePermissionsBody.validate({ permissions: {} }).error).toBeDefined();
    expect(
      updateRolePermissionsBody.validate({ permissions: { assign_loot: 'true' } }).error,
    ).toBeDefined();
    expect(
      updateRolePermissionsBody.validate({ permissions: { assign_loot: true } }).error,
    ).toBeUndefined();
  });
});
