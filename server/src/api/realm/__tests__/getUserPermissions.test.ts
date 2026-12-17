// Droits renvoyés à l'interface (my-permissions) : ceux de la guilde (SIMS-150).

import { getUserPermissions } from '../usecases/getUserPermissions';

const getRealmUserRole = vi.fn();
const getRealmRolePermissions = vi.fn();

vi.mock('../realm.access', () => ({ assertRealmExists: vi.fn().mockResolvedValue({ id: 3 }) }));
vi.mock('../realm.repository', () => ({
  default: { getRealmUserRole: (...a: unknown[]) => getRealmUserRole(...a) },
}));
vi.mock('../../realm_permissions/realm_permissions.resolve', () => ({
  getRealmRolePermissions: (...a: unknown[]) => getRealmRolePermissions(...a),
}));

describe('getUserPermissions', () => {
  it('returns the role and the permissions in force in the guild', async () => {
    getRealmUserRole.mockResolvedValue('member');
    getRealmRolePermissions.mockResolvedValue({ assign_loot: true });

    await expect(getUserPermissions(3, 'u1')).resolves.toEqual({
      role: 'member',
      permissions: { assign_loot: true },
    });
    expect(getRealmRolePermissions).toHaveBeenCalledWith(3, 'member');
  });
});
