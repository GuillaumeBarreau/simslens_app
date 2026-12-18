import {
  ActionIcon,
  Box,
  Collapse,
  Group,
  Menu,
  Progress,
  Skeleton,
  Stack,
  Table,
  Tooltip,
} from '@mantine/core';
import {
  IconDots,
  IconExternalLink,
  IconListDetails,
  IconPackage,
  IconPackageOff,
} from '@tabler/icons-react';
import { Text } from 'components/design-system/atoms';
import { DroptimizerUpdateButton } from 'components/domain/droptimizer';
import { CharacterGear } from 'components/domain/tracking/CharacterGear';
import { PlayerLootsTable } from 'components/domain/tracking/PlayerLootsTable';
import { useSpecializationLabel } from 'hooks/useSpecializationLabel';
import { WishlistIconStrip } from 'pages/WishlistPage/components/WishlistIconStrip';
import type { ItemDemand } from 'pages/WishlistPage/rosterLoot';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { ImportedLootRow } from 'services/tracking.service';
import type { GearSnapshot } from 'types/character.types';
import { specializationIconPath } from 'utils/specializations';

import { getReportUrl, normalizeClass } from '../../../utils';
import type { GearProgress } from '../gearProgress';
import classes from '../TrackingPage.module.css';
import type { ModeReport, SimMode, TrackingView } from '../trackingStatus';
import { LastSim, ModePills, SimStateBadge } from './SimState';

export interface Character {
  id: number;
  name: string;
  class: string | number;
  specialization?: {
    id: number;
    name: string;
    role: string;
  };
  role?: string;
  realm: string;
  ilvl: number;
  currentPeriodKeyCount: number;
  score: number;
  region?: string;
  archived?: boolean;
  isBackup?: boolean;
  lastModified?: number;
  thumbnail?: string;
  recentReportId: string | null;
  recentReportTimestamp?: number | string | null;
  reportsByDifficulty?: Record<SimMode, ModeReport | null> | null;
  discordTag?: string;
  status?: string;
  /** Roster de la guilde (SIMS-159) ; null : non assigné. */
  rosterId?: number | null;
}

export interface TrackingTableRowProps {
  character: Character;
  view: TrackingView;
  /** État des sims, mise à jour Droptimizer et lien du rapport. */
  showSims?: boolean;
  /** Clés de la semaine et score Mythique+. */
  showMythicPlus?: boolean;
  showGear: boolean;
  isExpanded: boolean;
  onToggle: (id: number) => void;
  difficulty: string;
  loots: ImportedLootRow[];
  gearData?: { snapshot: GearSnapshot } | null;
  gearBulkReady?: boolean;
  guild?: string;
  extension?: string;
  staleAfterDays: number;
  showSimDate: boolean;
  columnCount: number;
  /**
   * Progression d'équipement (WoW Forever, SIMS-161) : objets de la wishlist
   * reçus, icônes de la wishlist et butins importés.
   */
  showProgress?: boolean;
  progress?: GearProgress;
  /** Demande par objet dans le roster, pour la pastille des icônes. */
  demand?: Map<number, ItemDemand>;
  /** Objet de wishlist suivi ; un clic sur une icône le choisit ou le retire. */
  highlightedItemId?: number | null;
  onToggleItem?: (itemId: number) => void;
}

/** Progression d'équipement : objets de la wishlist reçus et disputés (SIMS-161). */
function ProgressCell({ progress }: { progress?: GearProgress }) {
  const { t } = useTranslation('tracking');
  if (!progress || progress.total === 0) {
    return (
      <Tooltip label={t('wishlist.empty_hint')} withArrow>
        <Text size="xs" c="dimmed">
          {t('wishlist.empty')}
        </Text>
      </Tooltip>
    );
  }
  const complete = progress.received >= progress.total;
  const counts = { received: progress.received, total: progress.total };
  const contestedNames = progress.contested
    .map((itemId) => {
      const wish = Object.values(progress.itemsBySlot).find((w) => w.itemId === itemId);
      return wish?.itemName ?? `#${itemId}`;
    })
    .join(', ');
  return (
    <Stack gap={4}>
      <Group gap={2} wrap="nowrap" align="flex-start">
        <Tooltip label={t('gear_progress.progress_hint', counts)} withArrow>
          <Text size="sm" className={classes.num} c={complete ? 'teal.4' : undefined}>
            {t('gear_progress.progress_value', counts)}
          </Text>
        </Tooltip>
        {/* Objets disputés : un chiffre en exposant, expliqué au survol (SIMS-163). */}
        {progress.contested.length > 0 && (
          <Tooltip
            label={t('gear_progress.contested_hint', {
              count: progress.contested.length,
              items: contestedNames,
            })}
            withArrow
            multiline
            maw={320}
          >
            <span
              tabIndex={0}
              className={classes.contested}
              aria-label={t('gear_progress.contested', { count: progress.contested.length })}
            >
              {progress.contested.length}
            </span>
          </Tooltip>
        )}
      </Group>
      <Progress
        value={progress.percent}
        size="xs"
        radius="xl"
        color={complete ? 'teal' : 'brand'}
        aria-label={t('gear_progress.progress_hint', counts)}
      />
    </Stack>
  );
}

/** Butins importés de RCLootCouncil : nombre et date du dernier. */
function LootsCell({ progress }: { progress?: GearProgress }) {
  const { t } = useTranslation('tracking');
  const count = progress?.loots ?? 0;
  if (count === 0) {
    return (
      <Tooltip label={t('gear_progress.loots_none')} withArrow>
        <Text size="sm" c="dimmed" className={classes.num}>
          —
        </Text>
      </Tooltip>
    );
  }
  return (
    <Stack gap={0}>
      <Text size="sm" className={classes.num}>
        {t('gear_progress.loots_count', { count })}
      </Text>
      {progress?.lastLootDate && (
        <Text size="xs" c="dimmed">
          {t('gear_progress.last_loot', { date: progress.lastLootDate })}
        </Text>
      )}
    </Stack>
  );
}

const NO_DEMAND = new Map<number, ItemDemand>();

function reportLink(character: Character, view: TrackingView) {
  if (view !== 'overview') {
    const report = character.reportsByDifficulty?.[view];
    return report ? report.id : null;
  }
  return character.recentReportId;
}

export const TrackingTableRow = React.memo<TrackingTableRowProps>(
  ({
    character,
    view,
    showSims = true,
    showMythicPlus = true,
    showGear,
    isExpanded,
    onToggle,
    difficulty,
    loots,
    gearData,
    gearBulkReady,
    guild,
    extension,
    staleAfterDays,
    showSimDate,
    columnCount,
    showProgress = false,
    progress,
    demand = NO_DEMAND,
    highlightedItemId = null,
    onToggleItem,
  }) => {
    const { t } = useTranslation('tracking');
    const specializationLabel = useSpecializationLabel();

    const rowRef = useRef<HTMLTableRowElement>(null);
    const [hasBeenVisible, setHasBeenVisible] = useState(false);
    useEffect(() => {
      if (!showGear || hasBeenVisible || !gearBulkReady) return;
      const el = rowRef.current;
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setHasBeenVisible(true);
        },
        { rootMargin: '400px' },
      );
      observer.observe(el);
      return () => observer.disconnect();
    }, [showGear, hasBeenVisible, gearBulkReady]);

    const keys = Number(character.currentPeriodKeyCount) || 0;
    const reportId = showSims ? reportLink(character, view) : null;
    const lastReport =
      character.recentReportId && character.recentReportTimestamp
        ? { id: character.recentReportId, timestamp: Number(character.recentReportTimestamp) }
        : null;
    const lootLabel =
      loots.length > 0
        ? t('row_actions.loots', { count: loots.length })
        : t('loots_table.no_loots');

    const handleClick = useCallback(
      (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest?.('a, button, [role="menu"]')) return;
        onToggle(character.id);
      },
      [onToggle, character.id],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle(character.id);
        }
      },
      [onToggle, character.id],
    );

    const stopPropagation = (e: React.SyntheticEvent) => e.stopPropagation();

    return (
      <React.Fragment>
        <Table.Tr
          className={classes.row}
          data-expanded={isExpanded || undefined}
          tabIndex={0}
          aria-expanded={isExpanded}
          ref={rowRef}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
        >
          <Table.Td visibleFrom="sm">
            <div className={classes.icons}>
              <img
                src={`/src/character/class/${normalizeClass(character.class)}-icon.svg`}
                alt=""
              />
              {character.specialization?.name && (
                <Tooltip label={specializationLabel(character.specialization.name)}>
                  <img
                    src={
                      specializationIconPath(character.specialization.name, character.class) ?? ''
                    }
                    alt={specializationLabel(character.specialization.name)}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </Tooltip>
              )}
            </div>
          </Table.Td>

          <Table.Td>
            <Group gap={8} wrap="nowrap">
              <Box hiddenFrom="sm" className={classes.icons}>
                <img
                  src={`/src/character/class/${normalizeClass(character.class)}-icon.svg`}
                  alt=""
                />
              </Box>
              {/* Vue progression : nom tronqué au-delà de sa colonne, complet au survol (SIMS-165). */}
              <Tooltip label={character.name} disabled={!showProgress} openDelay={400} withArrow>
                <Text
                  fw={600}
                  className={`class-${character.class}`}
                  size="sm"
                  truncate
                  miw={0}
                  maw={showProgress ? 150 : undefined}
                >
                  {character.name}
                </Text>
              </Tooltip>
            </Group>
          </Table.Td>

          {/* Vue progression (SIMS-163) : la place de l'iLvl revient aux icônes. */}
          {!showProgress && (
            <Table.Td visibleFrom="sm">
              <Text size="sm" className={classes.num}>
                {character.ilvl}
              </Text>
            </Table.Td>
          )}

          {showMythicPlus && (
            <>
              <Table.Td visibleFrom="sm">
                <Text size="sm" className={classes.num} c={keys >= 4 ? 'teal.4' : 'dimmed'}>
                  {keys}
                </Text>
              </Table.Td>

              <Table.Td visibleFrom="sm">
                <Text size="sm" className={classes.num} c={character.score ? undefined : 'dimmed'}>
                  {Math.floor(character.score)}
                </Text>
              </Table.Td>
            </>
          )}

          {showProgress && (
            <>
              <Table.Td visibleFrom="sm">
                <ProgressCell progress={progress} />
              </Table.Td>
              <Table.Td visibleFrom="md">
                {progress && progress.total > 0 ? (
                  <WishlistIconStrip
                    characterClass={String(character.class)}
                    itemsBySlot={progress.itemsBySlot}
                    demand={demand}
                    highlightedId={highlightedItemId}
                    onToggle={(itemId) => onToggleItem?.(itemId)}
                    iconSize={32}
                    singleLine
                  />
                ) : (
                  <Text size="xs" c="dimmed">
                    {t('wishlist.empty')}
                  </Text>
                )}
              </Table.Td>
              <Table.Td visibleFrom="sm">
                <LootsCell progress={progress} />
              </Table.Td>
            </>
          )}

          {showSims && (
            <Table.Td>
              {view === 'overview' ? (
                <ModePills character={character} staleAfterDays={staleAfterDays} />
              ) : (
                <SimStateBadge
                  mode={view}
                  report={character.reportsByDifficulty?.[view] ?? null}
                  staleAfterDays={staleAfterDays}
                  showAge={showSimDate}
                />
              )}
            </Table.Td>
          )}

          {showSimDate && view === 'overview' && (
            <Table.Td visibleFrom="sm">
              <LastSim report={lastReport} staleAfterDays={staleAfterDays} />
            </Table.Td>
          )}

          <Table.Td>
            <Group gap={4} justify="flex-end" wrap="nowrap">
              {showSims && (
                <DroptimizerUpdateButton
                  characterName={character.name}
                  mythicReport={character.reportsByDifficulty?.mythic}
                  staleAfterDays={staleAfterDays}
                />
              )}
              {reportId ? (
                <Tooltip
                  label={
                    view === 'overview'
                      ? t('row_actions.open_report')
                      : t('row_actions.open_report_mode', { mode: t(`modes.${view}`) })
                  }
                  withArrow
                >
                  <ActionIcon
                    component="a"
                    href={getReportUrl(reportId, character.specialization?.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="subtle"
                    color="gray"
                    size="md"
                    aria-label={t('row_actions.open_report')}
                    onClick={stopPropagation}
                  >
                    <IconExternalLink size={16} stroke={1.5} />
                  </ActionIcon>
                </Tooltip>
              ) : (
                <Box w={28} aria-hidden />
              )}
              <Menu position="bottom-end" withinPortal shadow="md">
                <Menu.Target>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="md"
                    aria-label={t('row_actions.more')}
                    onClick={stopPropagation}
                  >
                    <IconDots size={16} stroke={1.5} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown onClick={stopPropagation}>
                  <Menu.Item
                    component={Link}
                    to={`/${guild}/${extension}/wishlist?characterId=${character.id}`}
                    leftSection={<IconListDetails size={16} stroke={1.5} />}
                  >
                    {t('row_actions.wishlist')}
                  </Menu.Item>
                  <Menu.Item
                    leftSection={
                      loots.length > 0 ? (
                        <IconPackage size={16} stroke={1.5} />
                      ) : (
                        <IconPackageOff size={16} stroke={1.5} />
                      )
                    }
                    onClick={() => onToggle(character.id)}
                  >
                    {isExpanded ? t('row_actions.hide_loots') : t('row_actions.show_loots')}
                    <Text size="xs" c="dimmed">
                      {lootLabel}
                    </Text>
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Table.Td>
        </Table.Tr>

        <Table.Tr className={classes.detailRow}>
          <Table.Td colSpan={columnCount}>
            {hasBeenVisible && gearBulkReady ? (
              <div style={{ display: showGear ? 'block' : 'none' }}>
                <CharacterGear
                  character={character as never}
                  difficulty={difficulty}
                  gearData={gearData as React.ComponentProps<typeof CharacterGear>['gearData']}
                />
              </div>
            ) : (
              showGear && gearBulkReady && <Skeleton height={120} radius="sm" my={4} />
            )}
            <Collapse in={isExpanded} transitionDuration={200}>
              <PlayerLootsTable loots={loots} characterName={character.name} />
            </Collapse>
          </Table.Td>
        </Table.Tr>
      </React.Fragment>
    );
  },
);

TrackingTableRow.displayName = 'TrackingTableRow';
