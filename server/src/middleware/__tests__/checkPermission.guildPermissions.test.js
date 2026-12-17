import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Droits des rôles réglés par la guilde (SIMS-150).

const checkPermission = require('../checkPermission');
const realmRepo = require('../../api/realm/realm.repository');
const realmPermissionsRepo = require('../../api/realm_permissions/realm_permissions.repository');

const BOT_TOKEN = 'bot-token-for-tests';

/** Exécute le middleware sur une requête factice ; renvoie la requête et l'issue. */
async function run(permission, { headers = {}, user = { id: 'u1' } } = {}) {
  const req = {
    headers,
    user,
    query: { realmId: '3' },
    body: {},
    params: {},
    baseUrl: '',
    path: '/t',
    originalUrl: '/t',
  };
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json: vi.fn(),
  };
  const next = vi.fn();
  await checkPermission(permission)(req, res, next);
  return { req, res, next };
}

let overrides;

beforeEach(() => {
  vi.stubEnv('DISCORD_BOT_TOKEN', BOT_TOKEN);
  vi.spyOn(realmRepo, 'getRealmUserRole').mockResolvedValue('member');
  overrides = vi.spyOn(realmPermissionsRepo, 'findRoleOverrides').mockResolvedValue([]);
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('checkPermission — droits réglés par la guilde (SIMS-150)', () => {
  it('applies the default permissions of the role without guild settings', async () => {
    expect((await run('assign_loot')).res.statusCode).toBe(403);
    const { next, req } = await run('view_roster');
    expect(next).toHaveBeenCalled();
    expect(req.realmPermissions).toMatchObject({ view_roster: true, assign_loot: false });
  });

  it('reads the settings of the checked realm, for the role of the caller', async () => {
    await run('view_roster');
    expect(overrides).toHaveBeenCalledWith(3, 'member');
  });

  it('grants a permission the guild gives to the role', async () => {
    overrides.mockResolvedValue([{ permission: 'assign_loot', granted: true }]);
    const { next, req } = await run('assign_loot');
    expect(next).toHaveBeenCalled();
    expect(req.realmPermissions.assign_loot).toBe(true);
  });

  it('refuses a permission the guild takes from the role', async () => {
    overrides.mockResolvedValue([{ permission: 'manage_wishlist', granted: false }]);
    const { next, res } = await run('manage_wishlist');
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  it('never lets a guild setting grant the realm management', async () => {
    overrides.mockResolvedValue([{ permission: 'manage_realm', granted: true }]);
    expect((await run('manage_realm')).res.statusCode).toBe(403);
  });

  it('reads the admin settings for an owner', async () => {
    realmRepo.getRealmUserRole.mockResolvedValue('owner');
    overrides.mockResolvedValue([{ permission: 'manage_instance', granted: true }]);
    const { next } = await run('manage_instance');
    expect(next).toHaveBeenCalled();
    expect(overrides).toHaveBeenCalledWith(3, 'admin');
  });

  it('keeps the default admin permissions for the bot, whatever the guild settings', async () => {
    overrides.mockResolvedValue([{ permission: 'signup_event', granted: false }]);
    const { next } = await run('signup_event', {
      headers: { 'x-internal-token': BOT_TOKEN },
      user: undefined,
    });
    expect(next).toHaveBeenCalled();
    expect(overrides).not.toHaveBeenCalled();
  });

  it('answers 500 when the settings cannot be read, rather than guessing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    overrides.mockRejectedValue(new Error('db down'));
    const { next, res } = await run('view_roster');
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(500);
  });
});
