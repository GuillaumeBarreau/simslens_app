import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { RosterWishlistTable } from './RosterWishlistTable';
import { WishlistDrawer } from './WishlistDrawer';
import { WishlistSlot } from './WishlistSlot';
import { WishlistSlotList } from './WishlistSlotList';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'name' in options ? `${key}:${options.name}` : key,
  }),
}));

vi.mock('components/domain/loot/WowheadLink', () => ({
  WowheadLink: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const lootItem = (id: number, name: string) => ({
  id,
  name,
  icon: 'inv_icon',
  quality: 4,
  itemLevel: 65,
  inventoryType: 8,
  allowableClasses: null,
});
const mocks = vi.hoisted(() => ({
  gameVersion: 'forever',
  useAvailableItems: vi.fn<(...args: unknown[]) => { data: never[]; isLoading: boolean }>(() => ({
    data: [],
    isLoading: false,
  })),
}));

vi.mock('hooks/queries', () => ({
  useAvailableItems: (...args: unknown[]) => mocks.useAvailableItems(...args),
  useRaids: () => ({ data: [{ id: 1, name: 'Barrow Deeps', sortOrder: 1 }], isLoading: false }),
  useBosses: () => ({
    data: [
      {
        id: 10,
        name: 'Chillhowl',
        raidId: 1,
        order: 1,
        loot: [lootItem(101, 'Snowrunners'), lootItem(102, 'Winterhide Cinch')],
      },
    ],
    isLoading: false,
  }),
}));

// Roster de la guilde (SIMS-159) : Ana joue dans le roster 2, Bob dans le roster 3.
const roster = vi.hoisted(() => ({ activeId: null as number | null }));
vi.mock('contexts', async () => ({
  useActiveRoster: () => ({ activeRosterId: roster.activeId }),
  filterByRoster: (
    await vi.importActual<typeof import('contexts/activeRoster')>('contexts/activeRoster')
  ).filterByRoster,
}));

const rosterWish = (characterId: number, name: string, rosterId: number, received = false) => ({
  slot: 'head',
  itemId: 101,
  itemName: 'Snowrunners',
  icon: 'inv_icon',
  received,
  specializationId: 1,
  character: { id: characterId, name, class: 'Mage', rosterId },
});

vi.mock('hooks/queries/useCharacterQueries', () => ({
  useRosterWishlists: () => ({
    data: [rosterWish(1, 'Ana', 2), rosterWish(2, 'Bob', 3, true)],
    isLoading: false,
  }),
  useRosterHiddenSpecWishlists: () => ({ data: [] }),
  useCopyWishlistFromMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('hooks/useGameVersion', () => ({ useGameVersion: () => mocks.gameVersion }));

vi.mock('hooks/useRouteParams', () => ({
  useRouteParams: () => ({ extension: 'Forever', season: 'progression' }),
}));

const wrap = (node: ReactNode) => render(<MantineProvider>{node}</MantineProvider>);

const baseProps = {
  characterClass: 'Monk',
  groups: [{ group: 'armor' as const, slots: ['head', 'shoulders'] }],
  wishlist: { head: { itemId: 1, itemName: 'Casque', icon: 'i', priority: 0 } },
  selectedSlot: null,
  sourceIndex: new Map([
    [
      1,
      {
        bossId: 1,
        bossName: 'Boss A',
        bossOrder: 1,
        dpsGain: 300,
        gainPercent: 0.3,
        hasSimData: true,
      },
    ],
  ]),
  difficulty: 'mythic' as const,
  onDifficultyChange: () => {},
};

describe('WishlistSlot — empty slot (SIMS-143)', () => {
  const slot = (item: unknown) =>
    wrap(
      <WishlistSlot
        slotKey="trinket1"
        slotLabel="Trinket"
        slotIcon="inventoryslot_trinket"
        item={item}
        onClick={() => {}}
        isSelected={false}
        showLabels={false}
      />,
    ).container.querySelector('[data-empty]');

  it('marks an empty slot, which the stylesheet fades out', () => {
    expect(slot(undefined)).not.toBeNull();
    expect(slot({ itemId: null })).not.toBeNull();
  });

  it('leaves a filled slot at full strength', () => {
    expect(slot({ itemId: 18465, icon: 'inv_jewelry_ring_01', quality: 3 })).toBeNull();
  });
});

describe('WishlistSlotList', () => {
  it('shows the wished item with its boss, and the best suggestion of an empty slot', () => {
    wrap(
      <WishlistSlotList
        {...baseProps}
        readOnly={false}
        onSelectSlot={() => {}}
        showInsights
        suggestions={{
          shoulders: {
            item: { id: 2, name: 'Épaulières', icon: 'j', quality: 4, inventoryType: 3 },
            bossName: 'Boss B',
            dpsGain: 4200,
            gainPercent: 4.2,
          },
        }}
      />,
    );
    expect(screen.getByText('Casque')).toBeTruthy();
    expect(screen.getByText('Boss A')).toBeTruthy();
    expect(screen.getByText('+300')).toBeTruthy();
    expect(screen.getByText(/list\.suggestion:Épaulières/)).toBeTruthy();
    expect(screen.getByText('+4.2k')).toBeTruthy();
  });

  it('opens a slot on click, unless the wishlist is read only', () => {
    const onSelect = vi.fn();
    const { unmount } = wrap(
      <WishlistSlotList
        {...baseProps}
        readOnly={false}
        onSelectSlot={onSelect}
        showInsights={false}
      />,
    );
    fireEvent.click(screen.getByText('list.empty_slot'));
    expect(onSelect).toHaveBeenCalledWith('shoulders');
    unmount();

    const readOnlySelect = vi.fn();
    wrap(
      <WishlistSlotList
        {...baseProps}
        readOnly
        onSelectSlot={readOnlySelect}
        showInsights={false}
      />,
    );
    fireEvent.click(screen.getByText('list.empty_slot'));
    expect(readOnlySelect).not.toHaveBeenCalled();
    expect(screen.queryByText('+300')).toBeNull();
  });
});

describe('WishlistDrawer — item categories (SIMS-118)', () => {
  const drawerProps = {
    slot: 'head',
    slotLabel: 'Tête',
    progress: { filled: 0, total: 16 },
    onClose: () => {},
    onSelect: async () => true,
    onRemove: () => {},
    classId: 8,
    sourceIndex: new Map(),
    showGains: false,
    difficultyLabel: '',
    nextSlot: null,
    onNext: () => {},
  };
  const lastSource = () => mocks.useAvailableItems.mock.calls.at(-1)?.[5];

  beforeEach(() => {
    mocks.useAvailableItems.mockClear();
    mocks.gameVersion = 'forever';
  });

  it('asks for raid loot first, then for the category the player picks', () => {
    wrap(<WishlistDrawer {...drawerProps} />);
    expect(lastSource()).toBe('raid');

    fireEvent.click(screen.getByText('drawer_flow.sources.craft'));
    expect(lastSource()).toBe('craft');

    expect(screen.queryByText('drawer_flow.other_hint')).toBeNull();
    fireEvent.click(screen.getByText('drawer_flow.sources.other'));
    expect(lastSource()).toBe('other');
    expect(screen.getByText('drawer_flow.other_hint')).toBeTruthy();
  });

  it('marks each item with the role it is made for, and none without a role', () => {
    const candidate = (id: number, name: string, role: string | null) => ({
      id,
      name,
      icon: 'i',
      quality: 4,
      itemLevel: 65,
      role,
    });
    mocks.useAvailableItems.mockReturnValue({
      data: [
        candidate(1, 'Tank Helm', 'tank'),
        candidate(2, 'Healer Helm', 'healer'),
        candidate(3, 'Dps Helm', 'dps'),
        candidate(4, 'Token', null),
      ] as never[],
      isLoading: false,
    });
    wrap(<WishlistDrawer {...drawerProps} />);
    expect(screen.getAllByRole('img', { name: 'drawer_flow.roles.tank' })).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: 'drawer_flow.roles.healer' })).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: 'drawer_flow.roles.dps' })).toHaveLength(1);
    expect(screen.getByText('Token')).toBeTruthy();
    mocks.useAvailableItems.mockReturnValue({ data: [], isLoading: false });
  });

  it('shows no category for a version limited to raid loot', () => {
    mocks.gameVersion = 'retail';
    wrap(<WishlistDrawer {...drawerProps} />);
    expect(screen.queryByText('drawer_flow.sources.craft')).toBeNull();
    expect(lastSource()).toBeUndefined();
  });
});

describe('<RosterWishlistTable /> (SIMS-159)', () => {
  const renderRoster = (path = '/g/Forever/wishlist?view=roster') =>
    render(
      <MantineProvider>
        <MemoryRouter initialEntries={[path]}>
          <RosterWishlistTable region="eu" realm="g" />
        </MemoryRouter>
      </MantineProvider>,
    );

  beforeEach(() => {
    roster.activeId = null;
  });

  it('keeps the place of the item summary when no item is chosen', () => {
    renderRoster();
    expect(screen.getByText('roster.highlight_hint')).toBeInTheDocument();
    expect(screen.queryByText('roster.highlight_clear')).toBeNull();
  });

  it('shows the item summary in that same place once an item is chosen', () => {
    renderRoster('/g/Forever/wishlist?view=roster&item=101');
    expect(screen.getByText('roster.highlight_clear')).toBeInTheDocument();
    expect(screen.queryByText('roster.highlight_hint')).toBeNull();
  });

  it('lists the characters of the whole guild by default', () => {
    renderRoster();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('keeps only the characters of the active roster', () => {
    roster.activeId = 2;
    renderRoster();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.queryByText('Bob')).toBeNull();
  });
});
