import '../../../i18n';

import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen } from '@testing-library/react';
import i18n from 'i18next';
import { MemoryRouter } from 'react-router-dom';

import { NoGuildAlert } from './NoGuildAlert';

const renderAlert = (props: React.ComponentProps<typeof NoGuildAlert> = {}) =>
  render(
    <MantineProvider>
      <MemoryRouter>
        <NoGuildAlert {...props} />
      </MemoryRouter>
    </MantineProvider>,
  );

describe('NoGuildAlert', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('fr');
  });

  it('propose de créer une guilde à qui n’en a pas', () => {
    renderAlert();

    expect(screen.getByText('Aucune Guilde Correspondante')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer un Royaume' })).toBeInTheDocument();
  });

  it('ne propose pas d’en créer une seconde à qui en a déjà une', () => {
    const onRefresh = vi.fn();
    renderAlert({ guildName: 'Example Guild', onRefresh });

    expect(screen.getByText('Aucun personnage dans « Example Guild »')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Créer un Royaume' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
