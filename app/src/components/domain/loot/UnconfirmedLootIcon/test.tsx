import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';

import { UnconfirmedLootIcon } from './index';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const show = (unconfirmed?: boolean | null) =>
  render(
    <MantineProvider>
      <UnconfirmedLootIcon unconfirmed={unconfirmed} />
    </MantineProvider>,
  );

describe('UnconfirmedLootIcon', () => {
  it('shows the mark for a loot awaiting confirmation', () => {
    show(true);
    expect(screen.getByRole('img', { name: 'loot_catalog.unconfirmed' })).toBeTruthy();
  });

  it('shows nothing for a confirmed loot or when the API says nothing', () => {
    show(false);
    show(undefined);
    show(null);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
