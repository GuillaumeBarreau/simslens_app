import { Alert, Box, Button, Container, Group, Stack, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconChevronRight,
  IconHistory,
  IconRefresh,
  IconReportAnalytics,
} from '@tabler/icons-react';
import { Text } from 'components/design-system/atoms';
import { TableSkeleton } from 'components/design-system/molecules/Skeleton';
import { isFeatureEnabled } from 'config/featureFlags';
import { hasFeature } from 'config/gameVersions';
import { filterByRoster, useActiveRoster, useDifficulty, useRealmAccess } from 'contexts';
import { useAuth } from 'contexts/AuthContext';
import {
  useEnchantChecks,
  useGearSnapshots,
  useImportedLoots,
  useRefreshRoster,
  useRosterWishlists,
  useTrackingRoster,
  useUserRealm,
} from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useReportImport } from 'hooks/useReportImport';
import { useSimStaleAfterDays } from 'hooks/useSimStaleAfterDays';
import { buildItemDemand, type RosterWish } from 'pages/WishlistPage/rosterLoot';
import React, { useCallback, useMemo, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import type { ImportedLootRow } from 'services/tracking.service';
import type { GearSnapshot } from 'types/character.types';
import { Permission } from 'types/permissions';
import { Can } from 'utils/auth';

import { formatTimestamp } from '../../utils';
import { roleOf } from '../RosterPage/rosterView';
import { GearProgressSummary, ItemFocusBar } from './components/GearProgressSummary';
import { TrackingSummary } from './components/TrackingSummary';
import { TrackingTable } from './components/TrackingTable';
import type { Character } from './components/TrackingTableRow';
import { TrackingFilters, TrackingViewSelector } from './components/TrackingToolbar';
import {
  buildGearProgress,
  countByProgress,
  type GearProgress,
  matchesProgress,
  wantsItem,
  wishedItemOptions,
} from './gearProgress';
import classes from './TrackingPage.module.css';
import { initState, reducer, type SortKey } from './TrackingPage.reducers';
import {
  countAnomalies,
  filterRoster,
  type GearAnomalyLevel,
  gearAnomalyLevel,
  readStoredView,
  SIM_MODES,
  stateSortValue,
  storeView,
  summarizeMode,
  type TrackingView,
} from './trackingStatus';

interface TrackingPageProps {
  onClose: () => void;
}

const EMPTY_ROSTER: Character[] = [];
const NO_CHARACTER_IDS: number[] = [];

/** Le tri porte-t-il sur une colonne affichée dans cette version du jeu ? */
function isSortAvailable(key: SortKey, hasSims: boolean, hasMythicPlus: boolean): boolean {
  if (key === 'report') return hasSims;
  // Sans sims, la progression remplace l'ilvl (SIMS-163).
  if (key === 'progress' || key === 'loots') return !hasSims;
  if (key === 'ilvl') return hasSims;
  if (key === 'keys' || key === 'score') return hasMythicPlus;
  return true;
}

function sortValue(
  c: Character,
  key: SortKey,
  view: TrackingView,
  staleAfterDays: number,
  progress?: GearProgress,
) {
  switch (key) {
    case 'name':
      return (c.name || '').toLowerCase();
    case 'spec':
      return (c.specialization?.name || '').toLowerCase();
    case 'ilvl':
      return Number(c.ilvl) || 0;
    case 'keys':
      return Number(c.currentPeriodKeyCount) || 0;
    case 'score':
      return Number(c.score) || 0;
    case 'report':
      return stateSortValue(c, view, staleAfterDays);
    // Part reçue d'abord, puis taille de la wishlist : 0/0 passe après 0/12.
    case 'progress':
      return (progress?.percent ?? 0) * 1000 + (progress?.total ?? 0);
    case 'loots':
      return progress?.loots ?? 0;
  }
}

const TrackingPage: React.FC<TrackingPageProps> = () => {
  const { t } = useTranslation('tracking');
  const { extension, guild } = useParams();
  const { difficulty } = useDifficulty();
  const { user, refetchUser } = useAuth();
  const { hasPermission } = useRealmAccess();
  const { data: currentRealm } = useUserRealm(user?.id ? String(user.id) : null);
  const textReportID = useRef<HTMLInputElement>(null);
  const [state, dispatch] = useReducer(reducer, undefined, () => initState(readStoredView()));
  const staleAfterDays = useSimStaleAfterDays();
  const { startImport, isSubmitting } = useReportImport({
    onSuccess: () => dispatch({ type: 'SET_INPUT_VALUE', payload: '' }),
  });
  const { sortDir, inputValue, inputError, showGear } = state;
  // Sans sims ni Mythique+ (WoW Forever), la page suit le seul équipement du
  // roster : ni modes de difficulté, ni états de sim, ni colonnes de clés.
  const gameVersion = useGameVersion();
  const hasSims = hasFeature(gameVersion, 'droptimizer');
  const hasMythicPlus = hasFeature(gameVersion, 'mythicPlus');
  const hasEnchantChecks = hasFeature(gameVersion, 'enchantChecks');
  const view: TrackingView = hasSims ? state.view : 'overview';
  const sortKey = isSortAvailable(state.sortKey, hasSims, hasMythicPlus)
    ? state.sortKey
    : hasSims
      ? 'ilvl'
      : 'progress';

  const realmId = currentRealm?.id;
  const { data: rosterData, isLoading, error: queryError } = useTrackingRoster(difficulty, realmId);
  // Roster choisi dans la navbar (SIMS-159) : le suivi ne montre que ses personnages.
  const { activeRosterId } = useActiveRoster();
  const roster = useMemo(
    () =>
      Array.isArray(rosterData)
        ? filterByRoster(rosterData as unknown as Character[], activeRosterId, (c) => c.rosterId)
        : EMPTY_ROSTER,
    [rosterData, activeRosterId],
  );
  // Sans sims (WoW Forever), le suivi montre la progression d'équipement de
  // chaque personnage : sa wishlist, ce qu'il a reçu, ce qu'il dispute (SIMS-161).
  const showProgress = !hasSims;
  const { data: rosterWishes } = useRosterWishlists(
    showProgress ? (currentRealm?.region ?? '') : '',
    currentRealm?.guildName ?? '',
  );
  const characterIds = useMemo(() => roster.map((c) => c.id), [roster]);
  // Seuls les vœux du roster affiché comptent dans la demande par objet.
  const wishes = useMemo(() => {
    if (!showProgress) return [];
    const ids = new Set(characterIds);
    return ((rosterWishes ?? []) as RosterWish[]).filter((w) => ids.has(w.character.id));
  }, [showProgress, rosterWishes, characterIds]);
  const demand = useMemo(() => buildItemDemand(wishes), [wishes]);
  const itemOptions = useMemo(() => wishedItemOptions(wishes, demand), [wishes, demand]);

  const { data: lootRows } = useImportedLoots(realmId);
  const { data: gearSnapshots, isSuccess: gearBulkReady } = useGearSnapshots(characterIds);
  const { data: enchantChecks } = useEnchantChecks(
    hasEnchantChecks ? characterIds : NO_CHARACTER_IDS,
  );
  const refreshRoster = useRefreshRoster();

  const lootsByCharacter = useMemo(() => {
    const map: Record<number, ImportedLootRow[]> = {};
    for (const row of lootRows ?? []) {
      const id = Number(row.characterID) || 0;
      (map[id] ??= []).push(row);
    }
    return map;
  }, [lootRows]);

  const progressById = useMemo(
    () => (showProgress ? buildGearProgress(wishes, demand, lootsByCharacter) : undefined),
    [showProgress, wishes, demand, lootsByCharacter],
  );
  const progressCounts = useMemo(
    () => countByProgress(characterIds, progressById ?? new Map()),
    [characterIds, progressById],
  );
  const rosterProgress = useMemo(() => {
    let received = 0;
    let total = 0;
    let loots = 0;
    for (const id of characterIds) {
      const progress = progressById?.get(id);
      received += progress?.received ?? 0;
      total += progress?.total ?? 0;
      loots += progress?.loots ?? 0;
    }
    return { received, total, loots };
  }, [characterIds, progressById]);
  const itemFilter = showProgress ? state.itemFilter : null;
  const toggleItem = useCallback(
    (itemId: number | null) => dispatch({ type: 'TOGGLE_ITEM_FILTER', payload: itemId }),
    [],
  );

  const gearByCharacter = useMemo(() => {
    if (!gearSnapshots) return {};
    const out: Record<number, { snapshot: GearSnapshot } | null> = {};
    for (const id of characterIds) {
      out[id] = gearSnapshots[id] ? { snapshot: gearSnapshots[id] } : null;
    }
    return out;
  }, [gearSnapshots, characterIds]);

  const anomalyByCharacter = useMemo(() => {
    const out: Record<number, GearAnomalyLevel | null> = {};
    if (!enchantChecks) return out;
    for (const id of characterIds) out[id] = gearAnomalyLevel(enchantChecks[id]);
    return out;
  }, [enchantChecks, characterIds]);

  const anomalyCounts = useMemo(
    () => (enchantChecks ? countAnomalies(roster, anomalyByCharacter) : null),
    [enchantChecks, roster, anomalyByCharacter],
  );

  const summaries = useMemo(() => {
    const now = Date.now();
    return Object.fromEntries(
      SIM_MODES.map((mode) => [mode, summarizeMode(roster, mode, staleAfterDays, now)]),
    ) as Record<(typeof SIM_MODES)[number], ReturnType<typeof summarizeMode>>;
  }, [roster, staleAfterDays]);

  const sortedRoster = useMemo(() => {
    const filtered = filterRoster(
      roster,
      {
        view,
        state: hasSims ? state.stateFilter : null,
        todoOnly: hasSims && state.todoOnly,
        search: state.search,
        anomaly: hasEnchantChecks ? state.anomalyFilter : 'all',
      },
      staleAfterDays,
      anomalyByCharacter,
    ).filter((c) => {
      if (!progressById) return true;
      const progress = progressById.get(c.id);
      if (
        state.classFilter !== 'all' &&
        String(c.class).toLowerCase() !== state.classFilter.toLowerCase()
      ) {
        return false;
      }
      if (state.roleFilter !== 'all' && roleOf(c) !== state.roleFilter) return false;
      if (!matchesProgress(progress, state.progressFilter)) return false;
      return itemFilter == null || wantsItem(progress, itemFilter);
    });
    return filtered.sort((a, b) => {
      const va = sortValue(a, sortKey, view, staleAfterDays, progressById?.get(a.id));
      const vb = sortValue(b, sortKey, view, staleAfterDays, progressById?.get(b.id));
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortDir === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });
  }, [
    roster,
    view,
    state.stateFilter,
    state.todoOnly,
    state.search,
    state.anomalyFilter,
    state.classFilter,
    state.roleFilter,
    state.progressFilter,
    itemFilter,
    progressById,
    hasSims,
    hasEnchantChecks,
    staleAfterDays,
    anomalyByCharacter,
    sortKey,
    sortDir,
  ]);

  const lastGlobalUpdate = useMemo(() => {
    const timestamps = roster
      .map((c) => c.lastModified)
      .filter((value): value is number => typeof value === 'number');
    return timestamps.length > 0 ? Math.max(...timestamps) : null;
  }, [roster]);

  const changeView = (next: TrackingView) => {
    storeView(next);
    dispatch({ type: 'SET_VIEW', payload: next });
  };

  const handleReportSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await startImport(inputValue);
    if (!result.ok) {
      dispatch({ type: 'SET_INPUT_ERROR', payload: result.error });
      textReportID.current?.focus();
      return;
    }
    dispatch({ type: 'SET_INPUT_ERROR', payload: null });
  };

  const handleUpdateRoster = async () => {
    if (!realmId) return;
    try {
      await refreshRoster.mutateAsync(realmId);
      await refetchUser();
      notifications.show({
        title: t('roster_update.success_title'),
        message: t('roster_update.success_message'),
        color: 'teal',
        autoClose: 5000,
      });
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      notifications.show({
        position: 'bottom-center',
        title: t('roster_update.error_title'),
        message: axiosErr?.response?.data?.message || t('roster_update.error_default'),
        color: 'red',
        autoClose: 5000,
      });
    }
  };

  if (queryError) {
    return (
      <Box p="md">
        <Alert color="red" title={t('error.loading')}>
          {queryError.message}
        </Alert>
      </Box>
    );
  }

  return (
    <Container my="xl" size="xl" className={classes.page}>
      <Stack gap="lg">
        <Box className={classes.panel} p="lg">
          <Group justify="space-between" align="flex-start" gap="md">
            <Stack gap={4} style={{ minWidth: 0 }}>
              <Text variant="section-label">{t('header.subtitle')}</Text>
              <Title order={2}>{t(hasSims ? 'header.title' : 'header.title_gear')}</Title>
              <Text size="sm" c="dimmed">
                {t(hasSims ? 'header.description' : 'header.description_gear')}
              </Text>
            </Stack>
            <Stack gap={6} align="flex-end">
              <Group gap="xs">
                {hasMythicPlus && (
                  <Button
                    component={Link}
                    to={`/${guild}/${extension}/keys-history`}
                    variant="subtle"
                    color="gray"
                    leftSection={<IconHistory size={16} stroke={1.5} />}
                    rightSection={<IconChevronRight size={14} />}
                  >
                    {t('header.keys_history')}
                  </Button>
                )}
                <Can I={Permission.EDIT_ROSTER}>
                  <Button
                    leftSection={<IconRefresh size={16} />}
                    onClick={handleUpdateRoster}
                    color="brand.5"
                    variant="light"
                    loading={refreshRoster.isPending}
                    disabled={!currentRealm}
                  >
                    {t('actions.refresh')}
                  </Button>
                </Can>
              </Group>
              {lastGlobalUpdate && (
                <Text size="xs" c="dimmed">
                  {t('header.last_updated', {
                    date: formatTimestamp(lastGlobalUpdate, { includeTime: true }),
                  })}
                </Text>
              )}
            </Stack>
          </Group>

          {hasSims && (
            <Can I={Permission.EDIT_ROSTER}>
              <form onSubmit={handleReportSubmit}>
                <Group gap="sm" mt="md" align="flex-start">
                  <TextInput
                    style={{ flex: '1 1 240px' }}
                    placeholder={t(
                      isFeatureEnabled('hps-sims')
                        ? 'import.placeholder_with_qe'
                        : 'import.placeholder',
                    )}
                    aria-label={t('import.button_default')}
                    value={inputValue}
                    onChange={(e) =>
                      dispatch({ type: 'SET_INPUT_VALUE', payload: e.currentTarget.value })
                    }
                    error={inputError}
                    ref={textReportID}
                    leftSection={<IconReportAnalytics size={16} stroke={1.5} />}
                  />
                  <Button
                    disabled={isSubmitting || !inputValue.trim()}
                    type="submit"
                    color="brand.5"
                  >
                    {isSubmitting ? t('import.button_importing') : t('import.button_default')}
                  </Button>
                </Group>
              </form>
            </Can>
          )}
        </Box>

        {hasSims && <TrackingViewSelector view={view} onChange={changeView} />}

        {hasSims && (
          <TrackingSummary
            summaries={summaries}
            view={view}
            stateFilter={state.stateFilter}
            onSelectMode={changeView}
            onSelectState={(mode, simState) => {
              storeView(mode);
              dispatch({ type: 'TOGGLE_STATE_FILTER', payload: { mode, state: simState } });
            }}
          />
        )}

        {showProgress && (
          <GearProgressSummary
            counts={progressCounts}
            active={state.progressFilter}
            received={rosterProgress.received}
            total={rosterProgress.total}
            loots={rosterProgress.loots}
            importPath={
              hasPermission(Permission.IMPORT_SIMC) && hasFeature(gameVersion, 'lootImport')
                ? `/${guild}/${extension}/import`
                : undefined
            }
            onSelect={(filter) => dispatch({ type: 'SET_PROGRESS_FILTER', payload: filter })}
          />
        )}

        <TrackingFilters
          state={state}
          gear={
            showProgress
              ? {
                  classFilter: state.classFilter,
                  roleFilter: state.roleFilter,
                  progressFilter: state.progressFilter,
                  itemFilter,
                  progressCounts,
                  itemOptions,
                  onClass: (value) => dispatch({ type: 'SET_CLASS_FILTER', payload: value }),
                  onRole: (value) => dispatch({ type: 'SET_ROLE_FILTER', payload: value }),
                  onProgress: (value) => dispatch({ type: 'SET_PROGRESS_FILTER', payload: value }),
                  // Le sélecteur remplace l'objet suivi ; le vider le retire.
                  onItem: (itemId) =>
                    dispatch({
                      type: 'TOGGLE_ITEM_FILTER',
                      payload: itemId ?? itemFilter,
                    }),
                }
              : undefined
          }
          showSims={hasSims}
          showAnomalies={hasEnchantChecks}
          anomalyCounts={anomalyCounts}
          visibleCount={sortedRoster.length}
          totalCount={roster.length}
          onSearch={(value) => dispatch({ type: 'SET_SEARCH', payload: value })}
          onTodoOnly={(value) => dispatch({ type: 'SET_TODO_ONLY', payload: value })}
          onAnomaly={(value) => dispatch({ type: 'SET_ANOMALY_FILTER', payload: value })}
          onShowGear={(value) => dispatch({ type: 'SET_SHOW_GEAR', payload: value })}
          onClearState={() => dispatch({ type: 'CLEAR_STATE_FILTER' })}
          onReset={() => dispatch({ type: 'RESET_FILTERS' })}
        />

        {showProgress && (
          <ItemFocusBar
            itemName={
              itemFilter == null
                ? null
                : (itemOptions.find((o) => o.itemId === itemFilter)?.name ?? `#${itemFilter}`)
            }
            demand={itemFilter == null ? undefined : demand.get(itemFilter)}
            onClear={() => toggleItem(itemFilter)}
          />
        )}

        {isLoading ? (
          <TableSkeleton columns={7} rows={10} />
        ) : (
          <TrackingTable
            sortedRoster={sortedRoster}
            view={view}
            showSims={hasSims}
            showMythicPlus={hasMythicPlus}
            showGear={showGear}
            gearByCharacter={gearByCharacter}
            gearBulkReady={gearBulkReady}
            handleSort={(key) => dispatch({ type: 'SORT_BY', payload: key })}
            sortKey={sortKey}
            sortDir={sortDir}
            difficulty={difficulty}
            lootsByCharacter={lootsByCharacter}
            guild={guild}
            extension={extension}
            staleAfterDays={staleAfterDays}
            isFiltered={roster.length > 0}
            progressByCharacter={progressById}
            demand={demand}
            itemFilter={itemFilter}
            onToggleItem={toggleItem}
          />
        )}
      </Stack>
    </Container>
  );
};

export default TrackingPage;
