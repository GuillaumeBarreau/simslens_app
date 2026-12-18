import {
  Badge,
  Button,
  CloseButton,
  Group,
  SegmentedControl,
  Select,
  Switch,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { Text } from 'components/design-system/atoms';
import { classesOf } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import { useTranslation } from 'react-i18next';

import { type RoleFilter, ROLES } from '../../RosterPage/rosterView';
import { PROGRESS_FILTERS, type ProgressFilter, type WishedItemOption } from '../gearProgress';
import type { State } from '../TrackingPage.reducers';
import {
  type AnomalyFilter,
  type GearAnomalyLevel,
  isTrackingView,
  SIM_MODES,
  type TrackingView,
} from '../trackingStatus';

export const VIEWS: readonly TrackingView[] = ['overview', ...SIM_MODES];

interface TrackingViewSelectorProps {
  view: TrackingView;
  onChange: (view: TrackingView) => void;
}

export function TrackingViewSelector({ view, onChange }: TrackingViewSelectorProps) {
  const { t } = useTranslation('tracking');
  return (
    <SegmentedControl
      value={view}
      onChange={(value) => isTrackingView(value) && onChange(value)}
      data={VIEWS.map((v) => ({ value: v, label: t(`modes.${v}`) }))}
      color="brand.5"
      radius="md"
      fullWidth
      maw={560}
    />
  );
}

/** Filtres de la progression d'équipement (SIMS-161), comme ceux de la page Roster. */
interface GearFilters {
  classFilter: string;
  roleFilter: RoleFilter;
  progressFilter: ProgressFilter;
  itemFilter: number | null;
  progressCounts: Record<ProgressFilter, number>;
  itemOptions: WishedItemOption[];
  onClass: (value: string) => void;
  onRole: (value: RoleFilter) => void;
  onProgress: (value: ProgressFilter) => void;
  onItem: (itemId: number | null) => void;
}

function GearFilterSelects({ gear }: { gear: GearFilters }) {
  const { t } = useTranslation(['tracking', 'roster']);
  const classKeys = classesOf(useGameVersion()).map((c) => c.key);
  return (
    <>
      <Select
        value={gear.classFilter}
        onChange={(value) => gear.onClass(value || 'all')}
        aria-label={t('gear_progress.filters.class')}
        data={[
          { value: 'all', label: t('roster:search.all_classes') },
          ...classKeys.map((key) => ({ value: key, label: t(`roster:classes.${key}`) })),
        ]}
        allowDeselect={false}
        w={170}
      />
      <Select
        value={gear.roleFilter}
        onChange={(value) => gear.onRole((value as RoleFilter) || 'all')}
        aria-label={t('gear_progress.filters.role')}
        data={[
          { value: 'all', label: t('roster:page.filters.all_roles') },
          ...[...ROLES, 'unknown' as const].map((role) => ({
            value: role,
            label: t(`roster:page.roles.${role}`),
          })),
        ]}
        allowDeselect={false}
        w={150}
      />
      <Select
        value={gear.progressFilter}
        onChange={(value) => gear.onProgress((value as ProgressFilter) || 'all')}
        aria-label={t('gear_progress.filters.progress')}
        data={PROGRESS_FILTERS.map((filter) => ({
          value: filter,
          label: t('gear_progress.filters.progress_option', {
            label: t(`gear_progress.states.${filter}`),
            count: gear.progressCounts[filter],
          }),
        }))}
        allowDeselect={false}
        w={210}
      />
      <Select
        value={gear.itemFilter == null ? null : String(gear.itemFilter)}
        onChange={(value) => gear.onItem(value ? Number(value) : null)}
        aria-label={t('gear_progress.filters.item')}
        placeholder={t('gear_progress.filters.item_placeholder')}
        data={gear.itemOptions.map((option) => ({
          value: String(option.itemId),
          label: t('gear_progress.filters.item_option', { ...option }),
        }))}
        searchable
        clearable
        nothingFoundMessage={t('empty_filtered.title')}
        w={300}
      />
    </>
  );
}

interface TrackingFiltersProps {
  state: Pick<State, 'view' | 'stateFilter' | 'todoOnly' | 'search' | 'anomalyFilter' | 'showGear'>;
  /** Filtres de la progression d'équipement ; absents dans une version avec sims. */
  gear?: GearFilters;
  /** Filtres d'état de sim ; masqués dans une version sans sims (WoW Forever). */
  showSims?: boolean;
  /** Filtre d'anomalies d'enchantement et de gemme ; masqué sans ces contrôles. */
  showAnomalies?: boolean;
  anomalyCounts: Record<GearAnomalyLevel, number> | null;
  visibleCount: number;
  totalCount: number;
  onSearch: (value: string) => void;
  onTodoOnly: (value: boolean) => void;
  onAnomaly: (value: AnomalyFilter) => void;
  onShowGear: (value: boolean) => void;
  onClearState: () => void;
  onReset: () => void;
}

export function TrackingFilters({
  state,
  gear,
  showSims = true,
  showAnomalies = true,
  anomalyCounts,
  visibleCount,
  totalCount,
  onSearch,
  onTodoOnly,
  onAnomaly,
  onShowGear,
  onClearState,
  onReset,
}: TrackingFiltersProps) {
  const { t } = useTranslation('tracking');
  const { view, search, showGear } = state;
  const stateFilter = showSims ? state.stateFilter : null;
  const todoOnly = showSims && state.todoOnly;
  const anomalyFilter = showAnomalies ? state.anomalyFilter : 'all';
  const hasGearFilters =
    !!gear &&
    (gear.classFilter !== 'all' ||
      gear.roleFilter !== 'all' ||
      gear.progressFilter !== 'all' ||
      gear.itemFilter != null);
  const hasFilters =
    !!stateFilter || todoOnly || !!search || anomalyFilter !== 'all' || hasGearFilters;

  const anomalyOptions = [
    { value: 'all', label: t('filters.gear.all') },
    ...(['none', 'orange', 'red'] as const).map((level) => ({
      value: level,
      label: t(`filters.gear.${level}`, { count: anomalyCounts?.[level] ?? 0 }),
    })),
  ];

  return (
    <Group justify="space-between" gap="sm" align="center">
      <Group gap="sm" align="center" style={{ flex: '1 1 520px' }}>
        <TextInput
          value={search}
          onChange={(e) => onSearch(e.currentTarget.value)}
          placeholder={t('filters.search')}
          aria-label={t('filters.search')}
          leftSection={<IconSearch size={16} stroke={1.5} />}
          rightSection={
            search ? (
              <CloseButton size="sm" onClick={() => onSearch('')} aria-label={t('filters.reset')} />
            ) : null
          }
          style={{ flex: '1 1 220px', maxWidth: 320 }}
        />
        {gear && <GearFilterSelects gear={gear} />}
        {showAnomalies && (
          <Tooltip label={t('filters.gear_hint')} multiline maw={300} withArrow>
            <Select
              value={anomalyFilter}
              onChange={(value) => onAnomaly((value as AnomalyFilter) ?? 'all')}
              data={anomalyOptions}
              aria-label={t('filters.gear_label')}
              allowDeselect={false}
              disabled={!anomalyCounts}
              w={200}
            />
          </Tooltip>
        )}
        {showSims && (
          <Tooltip label={t('filters.todo_only_hint')} withArrow>
            <Switch
              checked={todoOnly}
              onChange={(e) => onTodoOnly(e.currentTarget.checked)}
              label={t('filters.todo_only')}
              color="brand.5"
            />
          </Tooltip>
        )}
        {stateFilter && view !== 'overview' && (
          <Badge
            variant="default"
            radius="sm"
            size="lg"
            tt="none"
            fw={500}
            rightSection={
              <CloseButton size="xs" onClick={onClearState} aria-label={t('filters.clear_state')} />
            }
          >
            {t('filters.active_state', {
              mode: t(`modes.${view}`),
              state: t(`state.${stateFilter}`),
            })}
          </Badge>
        )}
        {hasFilters && (
          <Button variant="subtle" color="gray" size="compact-sm" onClick={onReset}>
            {t('filters.reset')}
          </Button>
        )}
      </Group>
      <Group gap="md" align="center">
        <Text size="xs" c="dimmed">
          {t('filters.results', { count: visibleCount, total: totalCount })}
        </Text>
        <Switch
          checked={showGear}
          onChange={(e) => onShowGear(e.currentTarget.checked)}
          label={t('filters.show_gear')}
          color="brand.5"
        />
      </Group>
    </Group>
  );
}
