// Droits des rôles et réglages de guilde (SIMS-150).

import { Permission } from '../config/permissions/permissions';
import {
  applyOverrides,
  CONFIGURABLE_ROLES,
  defaultPermissions,
  isConfigurablePermission,
  LOCKED_PERMISSIONS,
  permissionRole,
} from '../realmRolePermissions';

describe('permissionRole', () => {
  it('reads the admin permissions for an owner', () => {
    expect(permissionRole('owner')).toBe('admin');
  });

  it.each(CONFIGURABLE_ROLES)('keeps the %s role', (role) => {
    expect(permissionRole(role)).toBe(role);
  });

  it.each([null, undefined, '', 'stranger'])('knows no role %j', (role) => {
    expect(permissionRole(role)).toBeNull();
  });
});

describe('defaultPermissions', () => {
  it('gives every permission a value for each role', () => {
    for (const role of CONFIGURABLE_ROLES) {
      expect(Object.keys(defaultPermissions(role)).sort()).toEqual(
        Object.values(Permission).sort(),
      );
    }
  });

  it('gives nothing to an unknown role', () => {
    expect(defaultPermissions('stranger')).toEqual({});
  });

  it('returns a copy the caller may change', () => {
    defaultPermissions('member').assign_loot = true;
    expect(defaultPermissions('member').assign_loot).toBe(false);
  });
});

describe('LOCKED_PERMISSIONS', () => {
  it('locks the realm management, with values of the Permission enum', () => {
    expect([...LOCKED_PERMISSIONS].sort()).toEqual(
      [Permission.DELETE_REALM, Permission.MANAGE_REALM].sort(),
    );
  });

  it('makes a locked or unknown permission not configurable', () => {
    expect(isConfigurablePermission(Permission.MANAGE_REALM)).toBe(false);
    expect(isConfigurablePermission('fly')).toBe(false);
    expect(isConfigurablePermission(Permission.MANAGE_INSTANCE)).toBe(true);
  });
});

describe('applyOverrides', () => {
  const defaults = defaultPermissions('member');

  it('changes only the permissions the guild set', () => {
    const permissions = applyOverrides(defaults, [
      { permission: Permission.ASSIGN_LOOT, granted: true },
      { permission: Permission.IMPORT_SIMC, granted: false },
    ]);
    expect(permissions).toEqual({
      ...defaults,
      [Permission.ASSIGN_LOOT]: true,
      [Permission.IMPORT_SIMC]: false,
    });
  });

  it('ignores a locked or unknown permission', () => {
    expect(
      applyOverrides(defaults, [
        { permission: Permission.MANAGE_REALM, granted: true },
        { permission: 'fly', granted: true },
      ]),
    ).toEqual(defaults);
  });

  it('does not change the defaults it is given', () => {
    applyOverrides(defaults, [{ permission: Permission.ASSIGN_LOOT, granted: true }]);
    expect(defaults[Permission.ASSIGN_LOOT]).toBe(false);
  });
});
