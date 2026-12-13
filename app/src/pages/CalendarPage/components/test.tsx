import '../../../i18n';

import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import i18n from 'i18next';
import type { RaidGroup } from 'types/raidGroup.types';

import CreateEventModal from './CreateEventModal';

const createEvent = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({ groups: [] as unknown[] }));
const idle = vi.hoisted(() => () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }));

vi.mock('hooks/queries', () => ({
  useCreateEvent: () => ({ mutateAsync: createEvent, isPending: false }),
  useUpdateEvent: idle,
  useDeleteEvent: idle,
  useCreateEventSeries: idle,
  useUpdateEventSeries: idle,
  useDeleteEventSeries: idle,
  useEvents: () => ({ data: [] }),
  useRaidGroups: () => ({ data: state.groups }),
  useRaids: () => ({
    data: [{ id: 10, name: 'Raid A', raid_difficulties: [{ id: 41, difficulty: 'normal' }] }],
  }),
}));
vi.mock('hooks/useRouteParams', () => ({ useRouteParams: () => ({ extension: 'forever' }) }));
vi.mock('hooks/useGameVersion', () => ({ useGameVersion: () => 'forever' }));

const group: RaidGroup = {
  id: 7,
  realmId: 3,
  raidId: 10,
  weekStart: '2026-12-16',
  weekEnd: '2026-12-22',
  closed: false,
  name: 'Groupe 1',
  note: null,
  raid: { id: 10, name: 'Raid A', maxPlayers: 40, image_button_small: null },
  members: [],
  sessions: [
    {
      id: 1,
      title: 'Raid A - Groupe 1',
      date: '2026-12-16',
      startTime: '20:00',
      endTime: '23:00',
      absentUserIds: [],
      responses: [],
    },
  ],
};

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
    state.groups = [group];
    await i18n.changeLanguage('fr');
  });
  afterEach(() => vi.useRealTimers());

  describe('opened from a raid group', () => {
    it('is the calendar form, already set on the raid and the group', async () => {
      renderModal({ group });

      // Mêmes champs que depuis le calendrier.
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Groupe de raid')).toBeInTheDocument();
      expect(screen.getByText('Jour')).toBeInTheDocument();
      // Titre proposé : le raid, puis le nom du groupe.
      await waitFor(() =>
        expect(screen.getByDisplayValue('Raid A - Groupe 1')).toBeInTheDocument(),
      );
      expect(screen.getByDisplayValue('Raid A — Groupe 1')).toBeInTheDocument();
    });

    it('creates the event the calendar would, reserved for the group', async () => {
      const onClose = vi.fn();
      renderModal({ group, onClose });
      await waitFor(() =>
        expect(screen.getByDisplayValue('Raid A - Groupe 1')).toBeInTheDocument(),
      );

      fireEvent.submit(screen.getByDisplayValue('Raid A - Groupe 1').closest('form')!);

      await waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
      // Le 16 a déjà une soirée : le premier jour libre de la semaine est le 17.
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          realmId: 3,
          title: 'Raid A - Groupe 1',
          raidGroupId: 7,
          raidDifficultyId: 41,
          startTime: dayjs('2026-12-17T20:00:00').toISOString(),
          endTime: dayjs('2026-12-17T23:59:00').toISOString(),
        }),
      );
      await waitFor(() => expect(onClose).toHaveBeenCalled());
    });

    it('plans the raid night on the day picked in the week of the group', async () => {
      renderModal({ group, groupDay: '2026-12-19' });
      await waitFor(() =>
        expect(screen.getByDisplayValue('Raid A - Groupe 1')).toBeInTheDocument(),
      );

      fireEvent.submit(screen.getByDisplayValue('Raid A - Groupe 1').closest('form')!);

      await waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          raidGroupId: 7,
          startTime: dayjs('2026-12-19T20:00:00').toISOString(),
        }),
      );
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
      raidGroupId: null,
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

    it('reserves the event for nobody, and does not ask for a day', () => {
      renderModal({ selectedDate: new Date('2026-12-17T00:00:00') });

      expect(screen.queryByText('Jour')).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue(/Groupe 1/)).not.toBeInTheDocument();
    });
  });
});
