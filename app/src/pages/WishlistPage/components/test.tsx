import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { RosterLootTable } from './RosterLootTable';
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
const rosterWish = (characterId: number, name: string, itemId: number, received = false) => ({
  slot: 'feet',
  itemId,
  specializationId: 1,
  received,
  character: { id: characterId, name, class: 'Mage' },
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
        loot: [lootItem(101, 'Snowrunners'), lootItem(102, 'Winterhide Cinch')],
      },
    ],
    isLoading: false,
  }),
}));

vi.mock('hooks/queries/useCharacterQueries', () => ({
  useRosterWishlists: () => ({
    data: [rosterWish(1, 'Zoe', 101), rosterWish(2, 'Abel', 101, true)],
    isLoading: false,
  }),
}));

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

describe('RosterLootTable', () => {
  it('lists under each boss the items still sought, with who wants them', () => {
    wrap(<RosterLootTable region="eu" realm="guild" onShowInRoster={() => {}} />);
    // Le nom du boss figure aussi dans le filtre « Boss ».
    expect(screen.getAllByText('Chillhowl').length).toBeGreaterThan(0);
    expect(screen.getByText('Snowrunners')).toBeTruthy();
    expect(screen.getByText('Zoe')).toBeTruthy();
    expect(screen.getByText('Abel')).toBeTruthy();
    // Personne ne veut cet objet : masqué tant que le filtre « recherchés » est actif.
    expect(screen.queryByText('Winterhide Cinch')).toBeNull();

    fireEvent.click(screen.getByLabelText('wishlist:loot.only_seeking'));
    expect(screen.getByText('Winterhide Cinch')).toBeTruthy();
  });

  it('opens the roster view on the chosen item', () => {
    const onShowInRoster = vi.fn();
    wrap(<RosterLootTable region="eu" realm="guild" onShowInRoster={onShowInRoster} />);
    fireEvent.click(screen.getByLabelText('wishlist:loot.show_in_roster'));
    expect(onShowInRoster).toHaveBeenCalledWith(101);
  });
});
