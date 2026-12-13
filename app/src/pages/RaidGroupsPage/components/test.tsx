import '../../../i18n';

import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import type { Character } from 'types/character.types';
import type { RaidGroup, RaidGroupResponse } from 'types/raidGroup.types';

import { type AvailabilitySlot, buildPlayers } from '../raidGroups';
import { raidGroupErrorMessage } from './notifyError';
import PlayerPickerModal from './PlayerPickerModal';
import RaidGroupPanel from './RaidGroupPanel';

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

const answer = (
  userId: string,
  status: string,
  overrides: Partial<RaidGroupResponse> = {},
): RaidGroupResponse => ({
  userId,
  characterId: 1,
  status,
  role: null,
  lateTime: null,
  isMember: userId !== 'C',
  ...overrides,
});

/** Deux soirées : le 16 (Bran en retard, Cleo candidate) et le 18 (Bran absent). */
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
      responses: [
        answer('A', 'PRESENT', { role: 'DPS' }),
        answer('B', 'LATE', { role: 'TANK', lateTime: '21:30' }),
        answer('C', 'LATE', { role: 'TANK', lateTime: '21:45' }),
      ],
    },
    {
      id: 2,
      title: 'Raid A — Groupe 1',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '23:00',
      absentUserIds: ['B'],
      responses: [answer('A', 'PRESENT', { role: 'DPS' }), answer('B', 'ABSENT')],
    },
  ],
});
const second = group({ id: 2, name: 'Groupe 2' });

const noop = () => {};
const UNLINK = 'Détacher du groupe (la soirée reste au calendrier, ouverte à tous)';

function renderPanel(props: Partial<Parameters<typeof RaidGroupPanel>[0]> = {}) {
  return render(
    <MantineProvider>
      <RaidGroupPanel
        group={first}
        weekGroups={[first, second]}
        players={players}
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
  // Samedi 12 décembre 2026 : la semaine du 16 est entièrement à venir.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-12T10:00:00'));
  Object.values(mutations).forEach((mutation) => mutation.mockReset());
});
afterEach(() => vi.useRealTimers());

describe('RaidGroupPanel', () => {
  const selectNight = (id: number) => fireEvent.click(screen.getByTestId(`night-${id}`));
  const member = (userId: string) => within(screen.getByTestId(`member-${userId}`));

  it('shows the group, the raid nights of its week and its players by role', () => {
    renderPanel();

    expect(screen.getByText('Raid A · Groupe 1')).toBeInTheDocument();
    expect(screen.getByText('2 / 40 joueurs')).toBeInTheDocument();
    expect(
      within(screen.getByTestId('day-2026-12-16')).getByText('20:00 – 23:00'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('day-2026-12-18')).getByText('20:00 – 23:00'),
    ).toBeInTheDocument();
    expect(screen.getByText('Tanks (1)')).toBeInTheDocument();
    expect(screen.getByText('DPS (1)')).toBeInTheDocument();
    expect(screen.getByText('Aria')).toBeInTheDocument();
    expect(screen.getByText('Bran')).toBeInTheDocument();
  });

  it('opens on the next raid night, and shows another one on click', () => {
    renderPanel();
    expect(screen.getByTestId('night-1')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/16 déc\. · 20:00 – 23:00/)).toBeInTheDocument();

    selectNight(2);

    expect(screen.getByTestId('night-2')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/18 déc\. · 20:00 – 23:00/)).toBeInTheDocument();
  });

  it('shows, under each raid night, how many members are ready and how many candidates wait', () => {
    renderPanel();

    expect(within(screen.getByTestId('night-1')).getByText('2 / 2 prêts')).toBeInTheDocument();
    expect(within(screen.getByTestId('night-1')).getByText('1 candidat')).toBeInTheDocument();
    expect(within(screen.getByTestId('night-2')).getByText('1 / 2 prêts')).toBeInTheDocument();
  });

  it('shows officers how many players are available on a day without raid night', () => {
    renderPanel({
      slotsByUser: new Map([
        ['A', [slot('2026-12-17')]],
        ['C', [slot('2026-12-17')]],
      ]),
    });

    expect(within(screen.getByTestId('day-2026-12-17')).getByText('2 disponibles')).toBeVisible();
    expect(within(screen.getByTestId('day-2026-12-19')).getByText('0 disponible')).toBeVisible();
    expect(within(screen.getByTestId('day-2026-12-16')).queryByText(/\d+ disponible/)).toBeNull();
  });

  it('flags a member signed up with the group whose declared slots do not cover the raid night', () => {
    renderPanel({
      slotsByUser: new Map([
        ['A', [slot('2026-12-18')]],
        ['B', [slot('2026-12-16'), slot('2026-12-18')]],
      ]),
    });
    expect(member('A').getByText('Sans créneau')).toBeInTheDocument();

    selectNight(2);
    expect(screen.queryByText('Sans créneau')).not.toBeInTheDocument();
  });

  it('flags a member without any declared slot, unless they answered themselves', () => {
    renderPanel();

    // Aria est inscrite d'office ; Bran a répondu « en retard » : sa réponse suffit.
    expect(member('A').getByText('Sans créneau')).toBeInTheDocument();
    expect(member('B').queryByText('Sans créneau')).not.toBeInTheDocument();
  });

  it('only tells a player about their own slots', () => {
    renderPanel({ canManage: false, knowsAllAvailabilities: false, currentUserId: 'A' });

    expect(screen.getAllByText('Sans créneau')).toHaveLength(1);
    expect(member('A').getByText('Sans créneau')).toBeInTheDocument();
    expect(screen.getByText('Votre groupe')).toBeInTheDocument();
    expect(screen.queryByText(/\d+ disponible/)).not.toBeInTheDocument();
  });

  it('hides every action from players and on archived weeks', () => {
    renderPanel({ canManage: false });

    expect(screen.queryByText('Ajouter des joueurs')).not.toBeInTheDocument();
    expect(screen.queryByText('Planifier une soirée')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Planifier une soirée le/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(UNLINK)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Aria')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('night-candidate-C')).queryByText('Ajouter'),
    ).not.toBeInTheDocument();
  });

  it('lets an officer open the player picker and plan a session', () => {
    const onAddPlayers = vi.fn();
    const onAddSession = vi.fn();
    renderPanel({ onAddPlayers, onAddSession });

    fireEvent.click(screen.getByText('Ajouter des joueurs'));
    fireEvent.click(screen.getByText('Planifier une soirée'));

    expect(onAddPlayers).toHaveBeenCalledWith(first);
    expect(onAddSession).toHaveBeenCalledWith(first);
  });

  it('plans a raid night on the day picked in the week, never on a day already gone', () => {
    const onAddSession = vi.fn();
    renderPanel({ onAddSession });

    fireEvent.click(
      within(screen.getByTestId('day-2026-12-17')).getByLabelText(/Planifier une soirée le/),
    );

    expect(onAddSession).toHaveBeenCalledWith(first, '2026-12-17');

    vi.setSystemTime(new Date('2026-12-18T10:00:00'));
    renderPanel({ onAddSession });
    const gone = screen.getAllByTestId('day-2026-12-17').at(-1) as HTMLElement;
    expect(within(gone).queryByLabelText(/Planifier une soirée le/)).not.toBeInTheDocument();
  });

  it('detaches the raid night shown from the group, leaving it in the calendar', () => {
    renderPanel();
    selectNight(2);
    fireEvent.click(screen.getByLabelText(UNLINK));

    expect(mutations.unlinkSession).toHaveBeenCalledWith(
      { eventId: 2, realmId: 3 },
      expect.any(Object),
    );
  });

  it('shows the answer of each member for the raid night, not a total over the week', () => {
    renderPanel();
    expect(member('A').getByText('Présent')).toBeInTheDocument();
    expect(member('B').getByText('En retard · 21:30')).toBeInTheDocument();

    selectNight(2);

    expect(member('A').getByText('Présent')).toBeInTheDocument();
    expect(member('B').getByText('Absent')).toBeInTheDocument();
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
          responses: [],
        },
      ],
    });
    renderPanel({ weekGroups: [first, raid20] });
    expect(member('A').getByText('Conflit')).toBeInTheDocument();

    selectNight(2);
    expect(member('A').queryByText('Conflit')).not.toBeInTheDocument();
  });

  it('shows no conflict when the other groups play at another time', () => {
    renderPanel({ weekGroups: [first, second] });
    expect(screen.queryByText('Conflit')).not.toBeInTheDocument();
  });

  it('shows an empty group, and invites the officer to pick a day', () => {
    renderPanel({ group: second });
    expect(
      screen.getByText('Aucune soirée planifiée. Choisissez un jour ci-dessus pour en créer une.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Aucun joueur affecté.')).toBeInTheDocument();
    expect(screen.queryByText(/Candidats/)).not.toBeInTheDocument();
  });

  describe('candidates of a raid night', () => {
    const candidate = (userId: string) => within(screen.getByTestId(`night-candidate-${userId}`));

    it('lists a player outside the group who answered, with the time they announced', () => {
      renderPanel();

      expect(screen.getByText('Candidats (1)')).toBeInTheDocument();
      expect(candidate('C').getByText('Cleo')).toBeInTheDocument();
      expect(candidate('C').getByText('A répondu · arrive à 21:45')).toBeInTheDocument();
    });

    it('lists a player whose declared slot covers the raid night', () => {
      renderPanel({ slotsByUser: new Map([['C', [slot('2026-12-18')]]]) });
      selectNight(2);

      expect(candidate('C').getByText('Créneau déclaré')).toBeInTheDocument();
    });

    it('has no candidate on a raid night nobody else is available for', () => {
      renderPanel();
      selectNight(2);

      expect(screen.getByText('Candidats (0)')).toBeInTheDocument();
      expect(screen.getByText('Aucun candidat pour cette soirée.')).toBeInTheDocument();
    });

    it('adds a candidate to the group with the role they announced', () => {
      renderPanel();
      fireEvent.click(candidate('C').getByText('Ajouter'));

      expect(mutations.addMember).toHaveBeenCalledWith(
        { groupId: 1, realmId: 3, payload: { userId: 'C', role: 'TANK', move: false } },
        expect.anything(),
      );
    });

    it('moves a candidate of another group only after an explicit confirmation', async () => {
      const elsewhere = group({
        id: 2,
        name: 'Groupe 2',
        members: [{ id: 5, userId: 'C', role: 'HEALER' }],
      });
      renderPanel({ weekGroups: [first, elsewhere] });

      expect(candidate('C').getByText('Déjà affecté à Groupe 2')).toBeInTheDocument();
      expect(candidate('C').queryByText('Ajouter')).not.toBeInTheDocument();
      fireEvent.click(candidate('C').getByText('Déplacer ici'));

      expect(
        await screen.findByText(/Cleo quittera Groupe 2 pour rejoindre Groupe 1/),
      ).toBeInTheDocument();
      expect(mutations.addMember).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText('Déplacer'));
      expect(mutations.addMember).toHaveBeenCalledWith(
        { groupId: 1, realmId: 3, payload: { userId: 'C', role: 'TANK', move: true } },
        expect.anything(),
      );
    });

    it('refuses any assignment once the group has reached the size of the raid', () => {
      renderPanel({
        group: { ...first, raid: { ...first.raid, maxPlayers: 2 } },
      });
      expect(candidate('C').getByText('Ajouter').closest('button')).toBeDisabled();
    });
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
