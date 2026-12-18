import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import RosterLootPage from './RosterLootPage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'count' in options ? `${key}:${String(options.count)}` : key,
  }),
}));
vi.mock('components/domain/loot/WowheadLink', () => ({
  WowheadLink: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('hooks/useRouteParams', () => ({
  useRouteParams: () => ({ guild: 'my-guild', extension: 'Forever', season: 'progression' }),
}));
vi.mock('hooks/useGameVersion', () => ({ useGameVersion: () => 'forever' }));
vi.mock('hooks/useSpecializationLabel', () => ({
  useSpecializationLabel: () => (spec?: string | null) => spec ?? '',
}));
// Roster choisi dans la navbar (SIMS-159) : toute la guilde par défaut.
const activeRoster = vi.hoisted(() => ({ id: null as number | null }));
vi.mock('contexts', async () => ({
  useAuth: () => ({ user: { id: 1, linkedCharacters: [{ id: 1 }] } }),
  useActiveRoster: () => ({ activeRosterId: activeRoster.id }),
  filterByRoster: (
    await vi.importActual<typeof import('contexts/activeRoster')>('contexts/activeRoster')
  ).filterByRoster,
}));

/** Zoe et Cleo jouent dans le roster 2, Abel dans le roster 3. */
const ROSTER_OF: Record<number, number> = { 1: 2, 2: 3, 3: 2 };

const mocks = vi.hoisted(() => ({ useCharacters: vi.fn<(...args: unknown[]) => void>() }));

const lootItem = (id: number, name: string) => ({
  id,
  name,
  icon: 'inv_icon',
  quality: 4,
  itemLevel: 65,
  inventoryType: 8,
  allowableClasses: null,
});
const wish = (
  characterId: number,
  name: string,
  itemId: number,
  itemName: string,
  slot = 'feet',
) => ({
  slot,
  itemId,
  itemName,
  specializationId: 1,
  received: false,
  character: {
    id: characterId,
    name,
    class: 'Mage',
    spec: 'Frost',
    rosterId: ROSTER_OF[characterId] ?? null,
  },
});

vi.mock('hooks/queries', () => ({
  useRaids: () => ({ data: [{ id: 1, name: 'Barrow Deeps', sortOrder: 1 }], isLoading: false }),
  useBosses: () => ({
    data: [
      {
        id: 10,
        name: 'Chillhowl',
        raidId: 1,
        order: 1,
        loot: [
          lootItem(101, 'Snowrunners'),
          // Cité par une seule source : en attente de confirmation (SIMS-141).
          { ...lootItem(102, 'Winterhide Cinch'), unconfirmed: true },
        ],
      },
      { id: 11, name: 'Emberjaw', raidId: 1, order: 2, loot: [lootItem(201, 'Cinderband')] },
    ],
    isLoading: false,
  }),
  useUserRealm: () => ({ data: { id: 7 } }),
  useCharacters: (...args: unknown[]) => {
    mocks.useCharacters(...args);
    return {
      data: [
        { id: 1, name: 'Zoe', class: 'Mage', status: 'approved', realmId: 7, rosterId: 2 },
        { id: 3, name: 'Cleo', class: 'Priest', status: 'approved', realmId: 7, rosterId: 2 },
        { id: 4, name: 'Dan', class: 'Rogue', status: 'pending', realmId: 7 },
        { id: 5, name: 'Eve', class: 'Druid', status: 'approved', archived: 1, realmId: 7 },
        // Personnage d'une autre guilde : ne doit jamais apparaître (SIMS-130).
        { id: 6, name: 'Finn', class: 'Hunter', status: 'approved', realmId: 8 },
      ],
    };
  },
}));
vi.mock('hooks/queries/useCharacterQueries', () => ({
  useRosterWishlists: () => ({
    data: [
      wish(1, 'Zoe', 101, 'Snowrunners'),
      wish(2, 'Abel', 101, 'Snowrunners'),
      wish(2, 'Abel', 201, 'Cinderband', 'finger1'),
    ],
    isLoading: false,
  }),
}));

function Location() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}

const open = (path = '/my-guild/Forever/roster-loot') =>
  render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <RosterLootPage />
        <Location />
      </MemoryRouter>
    </MantineProvider>,
  );

const memberNames = () =>
  screen
    .getAllByTestId('member-row')
    .map((row) => row.textContent?.match(/Zoe|Abel|Cleo|Dan|Eve|Finn/)?.[0]);

describe('RosterLootPage', () => {
  beforeEach(() => {
    activeRoster.id = null;
  });

  it('keeps only the characters of the roster shown in the navbar (SIMS-159)', () => {
    activeRoster.id = 2;
    open();
    expect(memberNames().sort()).toEqual(['Cleo', 'Zoe']);
  });

  it('marks the loot awaiting confirmation, and only that one (SIMS-141)', () => {
    open('/my-guild/Forever/roster-loot?boss=boss-10');
    const marks = screen.getAllByLabelText('loot_catalog.unconfirmed');
    expect(marks).toHaveLength(1);
    const row = marks[0].closest('[role="button"]');
    expect(row?.textContent).toContain('Winterhide Cinch');
  });

  it('lists the whole roster, members without a wishlist included', () => {
    open();
    expect(screen.getByText('common:navigation.roster_loot')).toBeTruthy();
    // Abel et Zoe ont une wishlist, Cleo pas encore ; ni les candidatures ni les archivés.
    expect(memberNames().sort()).toEqual(['Abel', 'Cleo', 'Zoe']);
    // Sans sélection, la complétion reste en mention sous le nom.
    expect(screen.getAllByText(/page\.progress_value/).length).toBe(2);
    expect(screen.getByText('loot.no_wishlist')).toBeTruthy();
    expect(screen.getByText('2 / 3')).toBeTruthy();
  });

  it('asks only for the characters of the guild (SIMS-130)', () => {
    open();
    expect(mocks.useCharacters).toHaveBeenCalledWith(7, { enabled: true });
    expect(screen.queryByText('Finn')).toBeNull();
  });

  it('narrows the roster to the characters who want loot from the chosen boss', () => {
    open();
    fireEvent.click(screen.getByText('Emberjaw'));
    expect(memberNames()).toEqual(['Abel']);
    expect(screen.getByTestId('location').textContent).toContain('boss=boss-11');
    // L'objet du boss figure dans le volet butin, et en clair dans la carte du
    // joueur, à la place de la complétion « x / x » (SIMS-134).
    const abel = screen.getByTestId('member-row');
    expect(within(abel).getByText('Cinderband')).toBeTruthy();
    expect(within(abel).queryByText(/page\.progress_value/)).toBeNull();
    expect(screen.getAllByText('Cinderband').length).toBe(2);

    fireEvent.click(screen.getByText('wishlist:loot.clear'));
    expect(memberNames().length).toBe(3);
    expect(screen.getByTestId('location').textContent).not.toContain('boss=');
  });

  it('narrows the roster to the characters who want the chosen item', () => {
    open('/my-guild/Forever/roster-loot?boss=boss-10');
    // Premier « Snowrunners » : la ligne du volet butin (les cartes suivent).
    fireEvent.click(screen.getAllByText('Snowrunners')[0]);
    expect(memberNames()).toEqual(['Abel', 'Zoe']);
    expect(screen.getByTestId('location').textContent).toContain('item=101');
    // Un objet que personne ne veut : le roster est vide, et le dit.
    fireEvent.click(screen.getByText('Winterhide Cinch'));
    expect(screen.queryAllByTestId('member-row')).toEqual([]);
    expect(screen.getByText('wishlist:loot.no_member')).toBeTruthy();
  });

  it('selects an item from the icon of a member, with its boss', () => {
    open();
    const abel = screen
      .getAllByTestId('member-row')
      .find((row) => row.textContent?.includes('Abel'));
    fireEvent.click(within(abel!).getByLabelText('Cinderband'));
    expect(memberNames()).toEqual(['Abel']);
    const location = screen.getByTestId('location').textContent;
    expect(location).toContain('item=201');
    expect(location).toContain('boss=boss-11');
  });

  it('opens the wishlist of a member', () => {
    open();
    fireEvent.click(screen.getByLabelText('roster.view — Abel'));
    expect(screen.getByTestId('location').textContent).toBe(
      '/my-guild/Forever/wishlist?characterId=2',
    );
  });
});
