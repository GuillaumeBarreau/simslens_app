import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen } from '@testing-library/react';

import RosterLootPage from './RosterLootPage';

const navigate = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('hooks/useRouteParams', () => ({
  useRouteParams: () => ({ guild: 'my-guild', extension: 'Forever', season: 'progression' }),
}));
vi.mock('pages/WishlistPage/components/RosterLootTable', () => ({
  RosterLootTable: ({
    realm,
    withHeading,
    onShowInRoster,
  }: {
    realm: string;
    withHeading?: boolean;
    onShowInRoster: (itemId: number) => void;
  }) => (
    <button type="button" onClick={() => onShowInRoster(101)}>
      {`table:${realm}:${String(withHeading)}`}
    </button>
  ),
}));

describe('RosterLootPage', () => {
  it('shows the loot table of the guild under its own title', () => {
    render(
      <MantineProvider>
        <RosterLootPage />
      </MantineProvider>,
    );
    expect(screen.getByText('navigation.roster_loot')).toBeTruthy();
    // Le titre est porté par la page : le tableau n'affiche pas le sien.
    expect(screen.getByText('table:my-guild:false')).toBeTruthy();
  });

  it('opens the roster view of the wishlist on the chosen item', () => {
    render(
      <MantineProvider>
        <RosterLootPage />
      </MantineProvider>,
    );
    fireEvent.click(screen.getByText('table:my-guild:false'));
    expect(navigate).toHaveBeenCalledWith('/my-guild/Forever/wishlist?view=roster&item=101');
  });
});
