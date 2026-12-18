import { Button, Group, Progress, Tooltip, UnstyledButton } from '@mantine/core';
import { IconFileImport, IconX } from '@tabler/icons-react';
import { Text } from 'components/design-system/atoms';
import type { ItemDemand } from 'pages/WishlistPage/rosterLoot';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import type { ProgressFilter } from '../gearProgress';
import classes from '../TrackingPage.module.css';

/** États affichés dans le résumé, dans l'ordre de lecture. */
const SUMMARY_STATES = ['missing', 'contested', 'complete', 'no_wishlist'] as const;

const STATE_COLOR: Record<(typeof SUMMARY_STATES)[number], string> = {
  missing: 'var(--mantine-color-orange-6)',
  contested: 'var(--mantine-color-red-6)',
  complete: 'var(--mantine-color-teal-6)',
  no_wishlist: 'var(--mantine-color-dark-3)',
};

interface GearProgressSummaryProps {
  counts: Record<ProgressFilter, number>;
  active: ProgressFilter;
  /** Objets de wishlist reçus et attendus, tous personnages confondus. */
  received: number;
  total: number;
  /** Butins importés de RCLootCouncil pour le roster. */
  loots: number;
  /** Lien vers l'import RCLootCouncil, quand le joueur peut importer. */
  importPath?: string;
  onSelect: (filter: ProgressFilter) => void;
}

/**
 * Progression d'équipement du roster (SIMS-161) : part des objets de wishlist
 * reçus, et nombre de joueurs dans chaque état ; un état cliqué filtre la liste.
 */
export function GearProgressSummary({
  counts,
  active,
  received,
  total,
  loots,
  importPath,
  onSelect,
}: GearProgressSummaryProps) {
  const { t } = useTranslation('tracking');
  const percent = total > 0 ? (received / total) * 100 : 0;

  return (
    <section className={classes.modeCard} aria-label={t('gear_progress.summary_label')}>
      <Group justify="space-between" wrap="wrap" gap="xs">
        <Text fw={700}>{t('gear_progress.summary_label')}</Text>
        <Group gap="md" wrap="nowrap">
          <Text size="xs" c="dimmed" className={classes.num}>
            {t('gear_progress.progress_hint', { received, total })}
          </Text>
          <Text size="xs" c="dimmed" className={classes.num}>
            {loots > 0
              ? t('gear_progress.loots_total', { count: loots })
              : t('gear_progress.loots_none')}
          </Text>
          {importPath && (
            <Button
              component={Link}
              to={importPath}
              size="compact-xs"
              variant="subtle"
              color="gray"
              leftSection={<IconFileImport size={14} stroke={1.5} />}
            >
              {t('gear_progress.import_link')}
            </Button>
          )}
        </Group>
      </Group>

      <Progress value={percent} size={8} radius="xl" color={percent >= 100 ? 'teal' : 'brand'} />

      <div className={classes.counters}>
        {SUMMARY_STATES.map((state) => {
          const isActive = active === state;
          return (
            <Tooltip key={state} label={t(`gear_progress.states_hint.${state}`)} withArrow>
              <UnstyledButton
                className={classes.counter}
                data-active={isActive || undefined}
                data-empty={counts[state] === 0 || undefined}
                aria-pressed={isActive}
                onClick={() => onSelect(isActive ? 'all' : state)}
              >
                <span
                  className={classes.dot}
                  style={{ '--dot-color': STATE_COLOR[state] } as CSSProperties}
                />
                {t(`gear_progress.states.${state}`)}
                <span className={classes.count}>{counts[state]}</span>
              </UnstyledButton>
            </Tooltip>
          );
        })}
      </div>
    </section>
  );
}

interface ItemFocusBarProps {
  /** Objet suivi ; null : le bandeau garde sa place et invite à choisir un objet. */
  itemName: string | null;
  demand: ItemDemand | undefined;
  onClear: () => void;
}

/**
 * Objet suivi : qui l'attend encore, qui l'a déjà reçu (SIMS-161). Toujours
 * affiché, sur une ligne et à hauteur fixe : choisir un objet ne décale pas le
 * tableau (SIMS-163). Les noms complets sont dans l'infobulle.
 */
export function ItemFocusBar({ itemName, demand, onClear }: ItemFocusBarProps) {
  const { t } = useTranslation('tracking');
  if (itemName == null) {
    return (
      <Group gap="sm" wrap="nowrap" className={classes.focusBar} data-empty>
        <Text size="sm" c="dimmed" truncate>
          {t('gear_progress.focus.hint')}
        </Text>
      </Group>
    );
  }
  const wishers = demand?.wishers ?? [];
  const names = (received: boolean) =>
    wishers
      .filter((w) => w.received === received)
      .map((w) => w.name)
      .join(', ') || t('gear_progress.focus.nobody');
  const seekingLine = `${t('gear_progress.focus.seeking')} : ${names(false)}`;
  const receivedLine = `${t('gear_progress.focus.received')} : ${names(true)}`;

  return (
    <Group gap="sm" wrap="nowrap" className={classes.focusBar} aria-live="polite">
      <Tooltip
        withArrow
        multiline
        maw={420}
        label={
          <>
            <Text size="xs">{seekingLine}</Text>
            <Text size="xs">{receivedLine}</Text>
          </>
        }
      >
        <Text size="sm" truncate style={{ minWidth: 0, flex: 1 }}>
          <Text span fw={700}>
            {itemName}
          </Text>
          {' · '}
          {t('gear_progress.focus.summary', {
            seeking: demand?.seeking ?? 0,
            received: demand?.received ?? 0,
          })}
          <Text span c="dimmed">
            {' — '}
            {seekingLine}
          </Text>
          <Text span c="teal.4">
            {' · '}
            {receivedLine}
          </Text>
        </Text>
      </Tooltip>
      <Button
        size="compact-xs"
        variant="subtle"
        color="gray"
        leftSection={<IconX size={14} />}
        onClick={onClear}
      >
        {t('gear_progress.focus.clear')}
      </Button>
    </Group>
  );
}
