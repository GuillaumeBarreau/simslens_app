import '../../../i18n';

import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import type { Character } from 'types/character.types';
import type { RaidGroup } from 'types/raidGroup.types';

import { type AvailabilitySlot, buildPlayers } from '../raidGroups';
import { raidGroupErrorMessage } from './notifyError';
import PlayerPickerModal from './PlayerPickerModal';
import RaidGroupCard from './RaidGroupCard';

const mutations = vi.hoisted(() => ({
  addMember: vi.fn(),
  removeMember: vi.fn(),
  updateRole: vi.fn(),
  unlinkSession: vi.fn(),
}));

vi.mock('hooks/queries', () => ({
  useAddRaidGroupMember: () => ({ mutate: mutations.addMember, isPending: false }),
  useRemoveRaidGroupMember: () => ({ mutate: mutations.removeMember, isPending: false }),
  useUpdateRaidGroupMemberRole: () => ({ mutate: mutations.updateRole, isPending: false }),
  useUnlinkRaidGroupSession: () => ({ mutate: mutations.unlinkSession, isPending: false }),
}));

const WEEK = '2026-12-16';

const character = (id: number, name: string, userId: string): Character =>
  ({ id, name, userId, class: 'mage', realm: 'x', status: 'approved' }) as Character;

const players = buildPlayers([
  character(1, 'Aria', 'A'),
  character(2, 'Bran', 'B'),
  character(3, 'Cleo', 'C'),
]);
const playersById = new Map(players.map((player) => [player.userId, player]));

const slot = (date: string): AvailabilitySlot => ({
  date,
  startTime: '20:00',
  endTime: '23:00',
  roles: ['DPS'],
});

function group(overrides: Partial<RaidGroup>): RaidGroup {
  return {
    id: 1,
    realmId: 3,
    raidId: 10,
    weekStart: WEEK,
    weekEnd: '2026-12-22',
    closed: false,
    name: 'Groupe 1',
    note: null,
    raid: { id: 10, name: 'Raid A', maxPlayers: 40, image_button_small: null },
    members: [],
    sessions: [],
    ...overrides,
  };
}

const first = group({
  id: 1,
  members: [
    { id: 1, userId: 'A', role: 'DPS' },
    { id: 2, userId: 'B', role: 'TANK' },
  ],
  sessions: [
    {
      id: 1,
      title: 'Raid A — Groupe 1',
      date: '2026-12-16',
      startTime: '20:00',
      endTime: '23:00',
      absentUserIds: [],
    },
    {
      id: 2,
      title: 'Raid A — Groupe 1',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '23:00',
      absentUserIds: ['B'],
    },
  ],
});
const second = group({ id: 2, name: 'Groupe 2' });

const noop = () => {};
const UNLINK = 'Détacher du groupe (la soirée reste au calendrier, ouverte à tous)';

function renderCard(props: Partial<Parameters<typeof RaidGroupCard>[0]> = {}) {
  return render(
    <MantineProvider>
      <RaidGroupCard
        group={first}
        players={playersById}
        slotsByUser={new Map()}
        canManage
        knowsAllAvailabilities
        currentUserId={null}
        onAddPlayers={noop}
        onAddSession={noop}
        onRename={noop}
        onDelete={noop}
        {...props}
      />
    </MantineProvider>,
  );
}

function renderPicker(target: RaidGroup, slotsByUser = new Map<string, AvailabilitySlot[]>()) {
  return render(
    <MantineProvider>
      <PlayerPickerModal
        group={target}
        groups={[first, second]}
        players={players}
        slotsByUser={slotsByUser}
        onClose={noop}
      />
    </MantineProvider>,
  );
}

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});

beforeEach(() => {
  Object.values(mutations).forEach((mutation) => mutation.mockReset());
});

describe('RaidGroupCard', () => {
  it('shows the sessions of the group and its players by role', () => {
    renderCard();

    expect(screen.getByText('Groupe 1')).toBeInTheDocument();
    expect(screen.getByText('2 / 40 joueurs')).toBeInTheDocument();
    expect(screen.getByText(/16 déc\. · 20:00 – 23:00/)).toBeInTheDocument();
    expect(screen.getByText(/18 déc\. · 20:00 – 23:00/)).toBeInTheDocument();
    expect(screen.getByText('Tanks (1)')).toBeInTheDocument();
    expect(screen.getByText('DPS (1)')).toBeInTheDocument();
    expect(screen.getByText('Aria')).toBeInTheDocument();
    expect(screen.getByText('Bran')).toBeInTheDocument();
  });

  it('flags a member who is no longer available for a session', () => {
    renderCard({
      slotsByUser: new Map([
        ['A', [slot('2026-12-16'), slot('2026-12-18')]],
        ['B', [slot('2026-12-16')]],
      ]),
    });

    expect(screen.getByText('Indisponible sur 1 soirée')).toBeInTheDocument();
    expect(screen.getAllByText(/Indisponible/)).toHaveLength(1);
  });

  it('flags a member without any declared availability on every session', () => {
    renderCard({ slotsByUser: new Map([['A', [slot('2026-12-16'), slot('2026-12-18')]]]) });
    expect(screen.getByText('Indisponible sur 2 soirées')).toBeInTheDocument();
  });

  it('only warns a player about their own availability', () => {
    renderCard({ canManage: false, knowsAllAvailabilities: false, currentUserId: 'A' });

    expect(screen.getAllByText(/Indisponible/)).toHaveLength(1);
    expect(screen.getByText('Votre groupe')).toBeInTheDocument();
  });

  it('hides every action from players and on archived weeks', () => {
    renderCard({ canManage: false });

    expect(screen.queryByText('Ajouter des joueurs')).not.toBeInTheDocument();
    expect(screen.queryByText('Planifier une soirée')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(UNLINK)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Aria')).not.toBeInTheDocument();
  });

  it('lets an officer open the player picker and plan a session', () => {
    const onAddPlayers = vi.fn();
    const onAddSession = vi.fn();
    renderCard({ onAddPlayers, onAddSession });

    fireEvent.click(screen.getByText('Ajouter des joueurs'));
    fireEvent.click(screen.getByText('Planifier une soirée'));

    expect(onAddPlayers).toHaveBeenCalledWith(first);
    expect(onAddSession).toHaveBeenCalledWith(first);
  });

  it('detaches a raid night from the group, leaving it in the calendar', () => {
    renderCard();
    fireEvent.click(screen.getAllByLabelText(UNLINK)[1]);

    expect(mutations.unlinkSession).toHaveBeenCalledWith(
      { eventId: 2, realmId: 3 },
      expect.any(Object),
    );
  });

  it('flags a member who declared an absence in the calendar', () => {
    renderCard();
    expect(screen.getByText('Absent à 1 soirée')).toBeInTheDocument();
  });

  it('flags a member expected by another group at the same time', () => {
    const raid20 = group({
      id: 9,
      raidId: 11,
      name: 'Raid 20',
      members: [{ id: 7, userId: 'A', role: 'DPS' }],
      sessions: [
        {
          id: 8,
          title: 'Raid 20',
          date: '2026-12-16',
          startTime: '21:00',
          endTime: '23:30',
          absentUserIds: [],
        },
      ],
    });
    renderCard({ weekGroups: [first, raid20] });
    expect(screen.getByText('Conflit sur 1 soirée')).toBeInTheDocument();
  });

  it('shows no conflict when the other groups play at another time', () => {
    renderCard({ weekGroups: [first, second] });
    expect(screen.queryByText(/Conflit sur/)).not.toBeInTheDocument();
  });

  it('shows an empty group', () => {
    renderCard({ group: second });
    expect(screen.getByText('Aucune soirée planifiée.')).toBeInTheDocument();
    expect(screen.getByText('Aucun joueur affecté.')).toBeInTheDocument();
  });
});

describe('PlayerPickerModal', () => {
  it('blocks a player already assigned to another group of the raid, and offers a move', () => {
    renderPicker(second);

    const aria = within(screen.getByTestId('candidate-A'));
    expect(aria.getByText('Déjà affecté à Groupe 1')).toBeInTheDocument();
    expect(aria.queryByText('Ajouter')).not.toBeInTheDocument();
    expect(aria.getByText('Déplacer ici')).toBeInTheDocument();
  });

  it('adds a free player with a plain assignment, never a move', () => {
    renderPicker(second);
    fireEvent.click(within(screen.getByTestId('candidate-C')).getByText('Ajouter'));

    expect(mutations.addMember).toHaveBeenCalledWith(
      { groupId: 2, realmId: 3, payload: { userId: 'C', role: 'DPS', move: false } },
      expect.anything(),
    );
  });

  it('moves a player only after an explicit confirmation', async () => {
    renderPicker(second);
    fireEvent.click(within(screen.getByTestId('candidate-A')).getByText('Déplacer ici'));

    expect(mutations.addMember).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Aria quittera Groupe 1 pour rejoindre Groupe 2/),
    ).toBeInTheDocument();
    expect(mutations.addMember).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Déplacer'));
    expect(mutations.addMember).toHaveBeenCalledWith(
      { groupId: 2, realmId: 3, payload: { userId: 'A', role: 'DPS', move: true } },
      expect.anything(),
    );
  });

  it('cancels a move without changing anything', async () => {
    renderPicker(second);
    fireEvent.click(within(screen.getByTestId('candidate-A')).getByText('Déplacer ici'));
    fireEvent.click(await screen.findByText('Annuler'));

    expect(mutations.addMember).not.toHaveBeenCalled();
  });

  it('marks the players of the group itself, without any action', () => {
    renderPicker(first);

    const aria = within(screen.getByTestId('candidate-A'));
    expect(aria.getByText('Dans ce groupe')).toBeInTheDocument();
    expect(aria.queryByText('Ajouter')).not.toBeInTheDocument();
    expect(aria.queryByText('Déplacer ici')).not.toBeInTheDocument();
  });

  it('shows who is available for the sessions of the group', () => {
    renderPicker(first, new Map([['C', [slot('2026-12-16'), slot('2026-12-18')]]]));
    expect(within(screen.getByTestId('candidate-C')).getByText('Disponible')).toBeInTheDocument();
  });

  it('shows how many sessions a player would miss, and who declared nothing', () => {
    renderPicker(first, new Map([['C', [slot('2026-12-16')]]]));

    expect(
      within(screen.getByTestId('candidate-C')).getByText('Manque 1 soirée'),
    ).toBeInTheDocument();
    renderPicker(second);
    expect(screen.getAllByText('Aucune disponibilité déclarée').length).toBeGreaterThan(0);
  });

  it('filters on available players and on a search', () => {
    renderPicker(second, new Map([['C', [slot('2026-12-16')]]]));

    fireEvent.click(screen.getByLabelText('Disponibles uniquement'));
    expect(screen.queryByTestId('candidate-B')).not.toBeInTheDocument();
    expect(screen.getByTestId('candidate-C')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Rechercher un joueur ou un personnage'), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText('Aucun joueur ne correspond.')).toBeInTheDocument();
  });

  it('refuses any assignment once the group has reached the size of the raid', () => {
    const full = group({
      id: 2,
      name: 'Groupe 2',
      raid: { id: 10, name: 'Raid A', maxPlayers: 1, image_button_small: null },
      members: [{ id: 9, userId: 'B', role: 'DPS' }],
    });
    renderPicker(full);

    expect(screen.getByText('Le groupe est complet.')).toBeInTheDocument();
    expect(
      within(screen.getByTestId('candidate-C')).getByText('Ajouter').closest('button'),
    ).toBeDisabled();
  });
});

describe('raidGroupErrorMessage', () => {
  const t = i18n.getFixedT('fr', 'raidGroups');

  it('translates the refusals of the API, as apiClient rejects them', () => {
    expect(raidGroupErrorMessage(t, { error: 'name_taken', message: 'raw' })).toBe(
      'Un groupe porte déjà ce nom pour ce raid cette semaine.',
    );
    expect(raidGroupErrorMessage(t, { error: 'week_closed', message: 'raw' })).toBe(
      'Cette semaine est terminée : elle ne peut plus être modifiée.',
    );
    expect(raidGroupErrorMessage(t, { error: 'event_outside_week', message: 'raw' })).toBe(
      'La soirée doit avoir lieu pendant la semaine du groupe.',
    );
  });

  it('names the group of a player who is already assigned', () => {
    expect(
      raidGroupErrorMessage(t, {
        error: 'already_assigned',
        message: 'raw',
        errors: [{ groupName: 'Groupe 1' }],
      }),
    ).toBe('Ce joueur est déjà affecté à Groupe 1 pour ce raid cette semaine.');
    expect(raidGroupErrorMessage(t, { error: 'already_assigned', message: 'raw' })).toBe(
      'Ce joueur est déjà affecté à un autre groupe de ce raid cette semaine.',
    );
  });

  it('falls back on the message of an unknown error', () => {
    expect(raidGroupErrorMessage(t, { error: 'server_error', message: 'Boom' })).toBe('Boom');
    expect(raidGroupErrorMessage(t, new Error('Network Error'))).toBe('Network Error');
  });
});
