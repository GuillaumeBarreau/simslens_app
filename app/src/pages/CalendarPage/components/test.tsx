import '../../../i18n';

import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import i18n from 'i18next';

import CreateEventModal from './CreateEventModal';

const createEvent = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({
  rosters: [] as Array<{ id: number; name: string; position: number; characterCount: number }>,
  activeRosterId: null as number | null,
}));
const idle = vi.hoisted(() => () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }));

vi.mock('hooks/queries', () => ({
  useCreateEvent: () => ({ mutateAsync: createEvent, isPending: false }),
  useUpdateEvent: idle,
  useDeleteEvent: idle,
  useCreateEventSeries: idle,
  useUpdateEventSeries: idle,
  useDeleteEventSeries: idle,
  useEvents: () => ({ data: [] }),
  useRaids: () => ({
    data: [{ id: 10, name: 'Raid A', raid_difficulties: [{ id: 41, difficulty: 'normal' }] }],
  }),
}));
vi.mock('contexts', () => ({
  useActiveRoster: () => ({ rosters: state.rosters, activeRosterId: state.activeRosterId }),
}));
vi.mock('hooks/useRouteParams', () => ({ useRouteParams: () => ({ extension: 'forever' }) }));
vi.mock('hooks/useGameVersion', () => ({ useGameVersion: () => 'forever' }));

function renderModal(props: Partial<Parameters<typeof CreateEventModal>[0]> = {}) {
  return render(
    <MantineProvider>
      <CreateEventModal opened onClose={() => {}} realmId={3} {...props} />
    </MantineProvider>,
  );
}

describe('CreateEventModal', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-12T10:00:00'));
    createEvent.mockReset().mockResolvedValue({});
    state.rosters = [
      { id: 2, name: 'Roster 2', position: 0, characterCount: 20 },
      { id: 3, name: 'Roster 3', position: 1, characterCount: 18 },
    ];
    state.activeRosterId = 2;
    await i18n.changeLanguage('fr');
  });
  afterEach(() => vi.useRealTimers());

  async function pickRaid() {
    fireEvent.click(screen.getByPlaceholderText('Sélectionner un raid'));
    fireEvent.click(await screen.findByRole('option', { name: 'Raid A' }));
  }

  describe('rosters of the guild', () => {
    it('reserves a new raid night for the roster shown in the navbar', async () => {
      const onClose = vi.fn();
      renderModal({ selectedDate: new Date('2026-12-17T00:00:00'), onClose });

      expect(screen.getByDisplayValue('Roster 2')).toBeInTheDocument();
      await pickRaid();
      // Titre proposé : le raid, puis le nom du roster.
      const title = await screen.findByDisplayValue('Raid A - Roster 2');

      fireEvent.submit(title.closest('form')!);

      await waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          realmId: 3,
          title: 'Raid A - Roster 2',
          rosterId: 2,
          raidDifficultyId: 41,
          startTime: dayjs('2026-12-17T20:00:00').toISOString(),
        }),
      );
      await waitFor(() => expect(onClose).toHaveBeenCalled());
    });

    it('opens the night to the whole guild when the navbar shows it', async () => {
      state.activeRosterId = null;
      renderModal({ selectedDate: new Date('2026-12-17T00:00:00') });

      await pickRaid();
      // Le sélecteur de raid et le titre proposé affichent tous deux « Raid A ».
      await waitFor(() => expect(screen.getAllByDisplayValue('Raid A')).toHaveLength(2));
      fireEvent.submit(screen.getByText('Description').closest('form')!);

      await waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
      expect(createEvent.mock.calls[0][0].rosterId).toBeUndefined();
    });

    it('does not ask for a roster when the guild has none', () => {
      state.rosters = [];
      state.activeRosterId = null;
      renderModal({ selectedDate: new Date('2026-12-17T00:00:00') });

      expect(screen.queryByText('Roster')).not.toBeInTheDocument();
    });

    it('lets anyone be signed up by default, roster or not', () => {
      renderModal({ selectedDate: new Date('2026-12-17T00:00:00') });

      expect(screen.getByText('Tous présents par défaut')).toBeInTheDocument();
    });
  });

  describe('opened on an existing event', () => {
    const event = {
      id: 5,
      title: 'Soirée spéciale',
      description: null,
      startTime: '2026-12-10T20:00:00',
      endTime: '2026-12-10T23:00:00',
      raidDifficultyId: 41,
      rosterId: null,
      raid_difficulty: { id: 41, raid: { id: 10, name: 'Raid A' } },
    } as unknown as NonNullable<Parameters<typeof CreateEventModal>[0]['event']>;

    it('keeps the stored title: opening an event to change its time does not rename it', async () => {
      renderModal({ event });

      // Le sélecteur de raid affiche « Raid A » : c'est le titre qui est contrôlé.
      const title = await screen.findByDisplayValue('Soirée spéciale');
      expect(title).toHaveAttribute('readonly');
      // Le titre proposé (« Raid A ») ne vient pas le remplacer après coup.
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(title).toHaveValue('Soirée spéciale');
    });
  });

  describe('opened from the calendar', () => {
    it('asks for the raid when the title cannot be generated, not for the read-only title', async () => {
      renderModal({ selectedDate: new Date('2026-12-16T00:00:00') });

      fireEvent.submit(screen.getByText('Description').closest('form')!);

      expect(await screen.findByText('Sélectionne un raid : le titre en est tiré')).toBeVisible();
      expect(screen.queryByText('Requis')).not.toBeInTheDocument();
      expect(createEvent).not.toHaveBeenCalled();
    });
  });
});
