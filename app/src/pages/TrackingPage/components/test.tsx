import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';

import type { TrackingView } from '../trackingStatus';
import { TrackingTable } from './TrackingTable';
import type { Character, TrackingTableRowProps } from './TrackingTableRow';

const flags = vi.hoisted(() => ({ simFreshness: false }));
const rowProps = vi.hoisted(() => [] as TrackingTableRowProps[]);

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('config/featureFlags', () => ({
  isFeatureEnabled: (feature: string) => (feature === 'sim-freshness' ? flags.simFreshness : true),
}));

// La ligne réelle tire le bouton Droptimizer, l'équipement et le routeur : on ne
// vérifie ici que ce que le tableau lui transmet.
vi.mock('./TrackingTableRow', () => ({
  TrackingTableRow: (props: TrackingTableRowProps) => {
    rowProps.push(props);
    return (
      <tr>
        <td>{props.character.name}</td>
      </tr>
    );
  },
}));

const character = {
  id: 1,
  name: 'Simmeuse',
  class: 'Mage',
  realm: 'Hyjal',
  ilvl: 650,
  currentPeriodKeyCount: 0,
  score: 0,
  recentReportId: 'abc',
  recentReportTimestamp: Date.now(),
} satisfies Character;

const renderTable = (
  view: TrackingView = 'overview',
  props: Partial<React.ComponentProps<typeof TrackingTable>> = {},
) =>
  render(
    <MantineProvider>
      <TrackingTable
        sortedRoster={[character]}
        view={view}
        showGear={false}
        handleSort={vi.fn()}
        sortKey="ilvl"
        sortDir="desc"
        difficulty="mythic"
        lootsByCharacter={{}}
        staleAfterDays={12}
        {...props}
      />
    </MantineProvider>,
  );

beforeEach(() => {
  rowProps.length = 0;
  flags.simFreshness = false;
});

describe('<TrackingTable /> — fraîcheur des sims (SIMS-199)', () => {
  it('masque la colonne « Dernier sim » tant que le drapeau est fermé', () => {
    renderTable();
    expect(screen.queryByText('sim_freshness.column')).toBeNull();
    expect(rowProps.at(-1)).toMatchObject({ showSimDate: false });
  });

  it('affiche la colonne drapeau ouvert', () => {
    flags.simFreshness = true;
    renderTable();
    expect(screen.getByText('sim_freshness.column')).toBeInTheDocument();
    expect(rowProps.at(-1)).toMatchObject({ showSimDate: true });
  });

  it('réserve « Dernier sim » à la vue d’ensemble : un mode porte l’âge dans son état', () => {
    flags.simFreshness = true;
    renderTable('heroic');
    expect(screen.queryByText('sim_freshness.column')).toBeNull();
    expect(screen.getByText(/table.state_mode/)).toBeInTheDocument();
    expect(rowProps.at(-1)).toMatchObject({ showSimDate: true, view: 'heroic' });
  });

  it('transmet le seuil de la guilde à chaque ligne', () => {
    renderTable();
    expect(rowProps.at(-1)).toMatchObject({ staleAfterDays: 12, character });
  });
});

describe('<TrackingTable /> — version sans sims ni Mythique+ (WoW Forever)', () => {
  it('affiche toutes les colonnes par défaut', () => {
    renderTable();
    for (const key of ['table.key', 'table.score', 'table.modes']) {
      expect(screen.getByText(new RegExp(key))).toBeInTheDocument();
    }
    expect(rowProps.at(-1)).toMatchObject({ showSims: true, showMythicPlus: true, columnCount: 7 });
  });

  it('retire les colonnes de clés, de score et d’état des sims', () => {
    flags.simFreshness = true;
    renderTable('overview', { showSims: false, showMythicPlus: false });
    for (const key of ['table.key', 'table.score', 'table.modes', 'sim_freshness.column']) {
      expect(screen.queryByText(new RegExp(key))).toBeNull();
    }
    expect(screen.getByText(/table.ilvl/)).toBeInTheDocument();
    expect(rowProps.at(-1)).toMatchObject({
      showSims: false,
      showMythicPlus: false,
      showSimDate: false,
      columnCount: 4,
    });
  });
});

describe('<TrackingTable /> — progression d’équipement de chaque joueur (SIMS-161)', () => {
  const progress = {
    itemsBySlot: {
      head: {
        slot: 'head',
        itemId: 10,
        itemName: 'Casque',
        specializationId: 1,
        character: { id: 1, name: 'Simmeuse', class: 'Mage' },
      },
    },
    total: 1,
    received: 0,
    percent: 0,
    contested: [10],
    loots: 2,
    lastLootDate: '2026/12/15',
  };
  const demand = new Map([[10, { itemId: 10, wishers: [], seeking: 2, received: 0 }]]);

  it('remplace le résumé de wishlist par la progression, les icônes et les butins', () => {
    const onToggleItem = vi.fn();
    renderTable('overview', {
      showSims: false,
      showMythicPlus: false,
      progressByCharacter: new Map([[1, progress]]),
      demand,
      itemFilter: 10,
      onToggleItem,
    });
    for (const key of [
      'gear_progress.column_progress',
      'wishlist.column',
      'gear_progress.column_loots',
    ]) {
      expect(screen.getByText(new RegExp(key))).toBeInTheDocument();
    }
    // La place de l'iLvl revient aux icônes de la wishlist (SIMS-163).
    expect(screen.queryByText(/table.ilvl/)).toBeNull();
    expect(rowProps.at(-1)).toMatchObject({
      showProgress: true,
      progress,
      demand,
      highlightedItemId: 10,
      onToggleItem,
      columnCount: 6,
    });
  });

  it('n’affiche pas ces colonnes sans progression transmise', () => {
    renderTable();
    expect(screen.queryByText('wishlist.column')).toBeNull();
    expect(screen.queryByText(/gear_progress.column_progress/)).toBeNull();
    expect(rowProps.at(-1)).toMatchObject({ showProgress: false });
  });
});
