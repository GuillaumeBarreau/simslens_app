import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import enInvite from 'locales/en/inviteSettings.json';
import enValidation from 'locales/en/validationSettings.json';
import frInvite from 'locales/fr/inviteSettings.json';
import frValidation from 'locales/fr/validationSettings.json';
import { MemoryRouter } from 'react-router-dom';

import { InviteCodesSettingsView } from './InviteCodesSettingsView';
import { PermissionsSettingsView } from './PermissionsSettingsView';
import { ValidationSettingsView } from './ValidationSettingsView';
import { WishlistSettingsView } from './WishlistSettingsView';

dayjs.extend(relativeTime);

// Seuil de fraîcheur des sims réglable par guilde (SIMS-228).

const flags = vi.hoisted(() => ({ simFreshness: true, realmPermissions: true }));
const service = vi.hoisted(() => ({ getSettings: vi.fn(), updateSettings: vi.fn() }));
const notify = vi.hoisted(() => vi.fn());
const invites = vi.hoisted(() => ({
  getInviteCodes: vi.fn(),
  getGuestMembers: vi.fn(),
  createInviteCode: vi.fn(),
  deleteInviteCode: vi.fn(),
  removeGuestMember: vi.fn(),
}));

// `t` stable, comme celui d'i18next : la vue recharge ses réglages quand il change.
const t = vi.hoisted(() => (key: string) => key);
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t }) }));

vi.mock('config/featureFlags', () => ({
  isFeatureEnabled: (feature: string) =>
    feature === 'sim-freshness'
      ? flags.simFreshness
      : feature === 'realm-permissions'
        ? flags.realmPermissions
        : true,
}));

vi.mock('contexts', () => ({
  useAuth: () => ({ user: { linkedCharacters: [{ id: 1, realmId: 7 }] }, selectedCharacterId: 1 }),
}));

vi.mock('@mantine/notifications', () => ({ notifications: { show: notify } }));

vi.mock('services/validationSettings.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('services/validationSettings.service')>()),
  validationSettingsService: service,
}));

vi.mock('services/invite.service', () => ({ inviteService: invites }));

const realms = vi.hoisted(() => ({ getRealm: vi.fn(), updateSettings: vi.fn() }));
const rolePermissions = vi.hoisted(() => ({
  get: vi.fn(),
  updateRole: vi.fn(),
  resetRole: vi.fn(),
}));
vi.mock('services/realmPermissions.service', () => ({
  realmPermissionsService: rolePermissions,
}));
vi.mock('services/realm.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('services/realm.service')>()),
  realmService: realms,
}));

const stored = {
  realmId: 7,
  allowedFightStyles: ['Patchwerk'],
  fightLength: 300,
  enemyCount: 1,
  raidBuffsConfig: {
    bloodlust: true,
    arcaneIntellect: true,
    fortitude: true,
    battleShout: true,
    mysticTouch: true,
    chaosBrand: true,
    skyfury: true,
    markOfTheWild: true,
    huntersMark: true,
    powerInfusion: false,
  },
  isDefault: false,
  simStaleAfterDays: 14,
};

let queryClient: QueryClient;

function renderView() {
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  vi.spyOn(queryClient, 'invalidateQueries');
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <ValidationSettingsView />
      </MantineProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  flags.simFreshness = true;
  notify.mockReset();
  service.getSettings.mockReset().mockResolvedValue(stored);
  service.updateSettings.mockReset().mockResolvedValue(stored);
});

describe('<ValidationSettingsView /> — seuil de fraîcheur des sims', () => {
  it('affiche le seuil enregistré par la guilde', async () => {
    renderView();
    const input = await screen.findByLabelText('sim_freshness.label');
    expect(input).toHaveValue('14 sim_freshness.unit');
    expect(service.getSettings).toHaveBeenCalledWith(7);
  });

  it('enregistre le nouveau seuil et rafraîchit sa lecture (roster, suivi)', async () => {
    renderView();
    const input = await screen.findByLabelText('sim_freshness.label');
    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'save' }));

    await waitFor(() =>
      expect(service.updateSettings).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ fightLength: 300, simStaleAfterDays: 3 }),
      ),
    );
    await waitFor(() =>
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['validation-settings', 7],
      }),
    );
  });

  it('masque le champ et ne transmet pas de seuil tant que le drapeau est fermé', async () => {
    flags.simFreshness = false;
    renderView();
    fireEvent.click(await screen.findByRole('button', { name: 'save' }));

    await waitFor(() => expect(service.updateSettings).toHaveBeenCalled());
    expect(screen.queryByLabelText('sim_freshness.label')).toBeNull();
    expect(service.updateSettings.mock.calls[0][1]).not.toHaveProperty('simStaleAfterDays');
  });
});

describe('textes du seuil de fraîcheur', () => {
  it.each([
    ['fr', frValidation],
    ['en', enValidation],
  ])('existent en %s', (_lang, locale) => {
    for (const key of ['title', 'label', 'description', 'unit'] as const) {
      expect(locale.sim_freshness[key]).toBeTruthy();
    }
    expect(locale.sim_freshness.description).toContain('{{min}}');
    expect(locale.sim_freshness.description).toContain('{{max}}');
  });
});

const inviteCode = (id: number, code: string, overrides: Record<string, unknown> = {}) => ({
  id,
  realmId: 7,
  code,
  createdBy: '1',
  expiresAt: null,
  maxUses: 3,
  useCount: 0,
  createdAt: '2026-10-01T00:00:00Z',
  ...overrides,
});

function renderInvites() {
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  vi.spyOn(queryClient, 'invalidateQueries');
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        {/* Dans l'application, la vue vit sous le routeur (la version du jeu se lit dans l'URL). */}
        <MemoryRouter initialEntries={['/Guild/Midnight/s1/settings']}>
          <InviteCodesSettingsView />
        </MemoryRouter>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

describe('<InviteCodesSettingsView />', () => {
  beforeEach(() => {
    invites.getInviteCodes
      .mockReset()
      .mockResolvedValue([inviteCode(1, 'ACTIVE1'), inviteCode(2, 'USEDUP2', { useCount: 3 })]);
    invites.getGuestMembers.mockReset().mockResolvedValue([
      {
        id: 40,
        realmId: 7,
        userId: '55',
        joinedAt: '2026-10-10T00:00:00Z',
        inviteCode: null,
        character: { name: 'Velyndra', class: 'mage', realm: 'hyjal' },
      },
    ]);
    invites.createInviteCode.mockReset().mockResolvedValue(inviteCode(3, 'FRESH3'));
    invites.deleteInviteCode.mockReset().mockResolvedValue(undefined);
    invites.removeGuestMember.mockReset().mockResolvedValue(undefined);
  });

  it('separates usable codes from used up ones and lists guests by character', async () => {
    renderInvites();
    const active = await screen.findByRole('region', { name: 'codes.title' });
    await waitFor(() => expect(active).toHaveTextContent('ACTIVE1'));
    expect(active).not.toHaveTextContent('USEDUP2');
    expect(screen.getByRole('region', { name: 'codes.inactive_title' })).toHaveTextContent(
      'USEDUP2',
    );
    expect(await screen.findByText('Velyndra')).toBeInTheDocument();
    expect(invites.getInviteCodes).toHaveBeenCalledWith(7);
  });

  it('shows a useful empty state without codes nor guests', async () => {
    invites.getInviteCodes.mockResolvedValue([]);
    invites.getGuestMembers.mockResolvedValue([]);
    renderInvites();
    expect(await screen.findByText('codes.empty')).toBeInTheDocument();
    expect(await screen.findByText('guests.empty')).toBeInTheDocument();
  });

  it('generates a code and highlights its link', async () => {
    renderInvites();
    fireEvent.click(await screen.findByRole('button', { name: 'create.submit' }));
    await waitFor(() =>
      expect(invites.createInviteCode).toHaveBeenCalledWith(7, { expiresAt: null, maxUses: 1 }),
    );
    expect(await screen.findByText(`${window.location.origin}/invite/FRESH3`)).toBeInTheDocument();
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['inviteCodes', 7] });
  });

  it('revokes a code only after confirmation', async () => {
    renderInvites();
    const active = await screen.findByRole('region', { name: 'codes.title' });
    await waitFor(() => expect(active).toHaveTextContent('ACTIVE1'));
    fireEvent.click(screen.getByRole('button', { name: 'codes.revoke' }));
    expect(invites.deleteInviteCode).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'codes.revoke' }));
    await waitFor(() => expect(invites.deleteInviteCode).toHaveBeenCalledWith(7, 1));
  });

  it('removes a guest only after confirmation', async () => {
    renderInvites();
    fireEvent.click(await screen.findByRole('button', { name: 'guests.remove' }));
    expect(invites.removeGuestMember).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'guests.remove' }));
    await waitFor(() => expect(invites.removeGuestMember).toHaveBeenCalledWith(7, 40));
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['guestMembers', 7] });
  });
});

describe('textes des invitations', () => {
  const keys = (value: unknown, prefix = ''): string[] =>
    value && typeof value === 'object'
      ? Object.entries(value).flatMap(([k, v]) => keys(v, `${prefix}${k}.`))
      : [prefix.slice(0, -1)];

  it('ont les mêmes clés en français et en anglais', () => {
    expect(keys(frInvite).sort()).toEqual(keys(enInvite).sort());
  });
});

// Verrouillage des wishlists par les officiers (SIMS-149).
describe('<WishlistSettingsView />', () => {
  function renderWishlistSettings() {
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    vi.spyOn(queryClient, 'invalidateQueries');
    return render(
      <QueryClientProvider client={queryClient}>
        <MantineProvider>
          <WishlistSettingsView />
        </MantineProvider>
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    notify.mockReset();
    realms.getRealm.mockReset().mockResolvedValue({ id: 7, wishlistLocked: false });
    realms.updateSettings.mockReset().mockResolvedValue({ id: 7, wishlistLocked: true });
  });

  it('shows the lock of the guild', async () => {
    realms.getRealm.mockResolvedValueOnce({ id: 7, wishlistLocked: true });
    renderWishlistSettings();
    expect(await screen.findByRole('switch', { name: 'lock.settings_label' })).toBeChecked();
    expect(realms.getRealm).toHaveBeenCalledWith(7);
  });

  it('locks the wishlists and refreshes every realm reading (wishlist page)', async () => {
    renderWishlistSettings();
    fireEvent.click(await screen.findByRole('switch', { name: 'lock.settings_label' }));

    await waitFor(() =>
      expect(realms.updateSettings).toHaveBeenCalledWith(7, { wishlistLocked: true }),
    );
    await waitFor(() =>
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['realm'] }),
    );
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ message: 'lock.saved_locked' }));
  });

  it('reports a failed save', async () => {
    realms.updateSettings.mockRejectedValueOnce(new Error('403'));
    renderWishlistSettings();
    fireEvent.click(await screen.findByRole('switch', { name: 'lock.settings_label' }));

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(expect.objectContaining({ message: 'lock.save_error' })),
    );
  });
});

// Droits des rôles propres à la guilde (SIMS-150).
describe('<PermissionsSettingsView />', () => {
  const role = (name: string, permissions: Record<string, boolean>, customized: string[] = []) => ({
    role: name,
    permissions,
    defaults: {},
    customized,
  });
  const matrix = {
    roles: [
      role('admin', { manage_realm: true, assign_loot: true }),
      role('moderator', { manage_realm: false, assign_loot: true }),
      role('member', { manage_realm: false, assign_loot: false }),
      role('guest', { manage_realm: false, assign_loot: false }),
    ],
    lockedPermissions: ['delete_realm', 'manage_realm'],
  };

  function renderPermissions() {
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    vi.spyOn(queryClient, 'invalidateQueries');
    return render(
      <QueryClientProvider client={queryClient}>
        <MantineProvider>
          <PermissionsSettingsView />
        </MantineProvider>
      </QueryClientProvider>,
    );
  }

  const row = (permission: string) =>
    screen.findByRole('switch', { name: new RegExp(`permissions.${permission}`) });

  beforeEach(() => {
    flags.realmPermissions = true;
    notify.mockReset();
    rolePermissions.get.mockReset().mockResolvedValue(matrix);
    rolePermissions.updateRole.mockReset().mockResolvedValue(matrix.roles[2]);
    rolePermissions.resetRole.mockReset().mockResolvedValue(matrix.roles[2]);
  });

  it('shows the permissions the guild gives to the members, read from the server', async () => {
    renderPermissions();
    expect(await row('assign_loot')).not.toBeChecked();
    expect(rolePermissions.get).toHaveBeenCalledWith(7);
  });

  it('shows every role, moderator and guest included', async () => {
    renderPermissions();
    await row('assign_loot');
    for (const name of ['admin', 'moderator', 'member', 'guest']) {
      expect(screen.getByText(`roles.${name}`)).toBeInTheDocument();
    }
  });

  it('saves a change of one permission of the selected role, and refreshes the rights', async () => {
    renderPermissions();
    fireEvent.click(await row('assign_loot'));

    await waitFor(() =>
      expect(rolePermissions.updateRole).toHaveBeenCalledWith(7, 'member', { assign_loot: true }),
    );
    await waitFor(() =>
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['realm'] }),
    );
  });

  it('does not let the realm management change', async () => {
    renderPermissions();
    fireEvent.click(await row('manage_realm'));
    expect(rolePermissions.updateRole).not.toHaveBeenCalled();
    expect(screen.getAllByText('locked').length).toBeGreaterThan(0);
  });

  it('marks a changed permission and restores the defaults of the role', async () => {
    rolePermissions.get.mockResolvedValue({
      ...matrix,
      roles: matrix.roles.map((r) =>
        r.role === 'member' ? role('member', { assign_loot: true }, ['assign_loot']) : r,
      ),
    });
    renderPermissions();
    await row('assign_loot');
    expect(screen.getByText('customized')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    await waitFor(() => expect(rolePermissions.resetRole).toHaveBeenCalledWith(7, 'member'));
  });

  it('stays read-only while the feature flag is closed', async () => {
    flags.realmPermissions = false;
    renderPermissions();
    fireEvent.click(await row('assign_loot'));
    expect(rolePermissions.updateRole).not.toHaveBeenCalled();
    expect(screen.getByText('read_only')).toBeInTheDocument();
  });
});
