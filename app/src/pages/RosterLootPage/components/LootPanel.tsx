import { Image, SegmentedControl, Stack, Switch, Text, TextInput } from '@mantine/core';
import { IconChevronDown, IconChevronRight, IconSearch } from '@tabler/icons-react';
import { UnconfirmedLootIcon } from 'components/domain/loot/UnconfirmedLootIcon';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import {
  type LootDemandGroup,
  type LootDemandRow,
  lootGroupKey,
} from 'pages/WishlistPage/rosterLoot';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getQualityColor } from 'utils/qualityColors';
import { resolveBlizzardIcon, resolveFallbackIcon } from 'utils/resolveIconPath';

import classes from '../RosterLootPage.module.css';

const ALL = 'all';

interface LootPanelProps {
  raids: Array<{ id: number; name: string }>;
  raidId: number | null;
  onRaidChange: (raidId: number | null) => void;
  groups: LootDemandGroup[];
  selectedGroupKey: string | null;
  selectedItemId: number | null;
  /** Choisit un boss (ou une catégorie) ; le même une seconde fois le désélectionne. */
  onSelectGroup: (key: string) => void;
  onSelectItem: (itemId: number, groupKey: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  onlySeeking: boolean;
  onOnlySeekingChange: (value: boolean) => void;
}

function ItemRow({
  row,
  selected,
  onSelect,
}: {
  row: LootDemandRow;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation(['wishlist', 'common']);
  const seeking = row.demand?.seeking ?? 0;
  const received = row.demand?.received ?? 0;
  // Le clic choisit l'objet ; l'infobulle Wowhead reste au survol.
  const select = (event: MouseEvent) => {
    event.preventDefault();
    onSelect();
  };
  return (
    // Pas un <button> : la ligne contient le lien Wowhead de l'objet.
    <div
      role="button"
      tabIndex={0}
      className={classes.itemRow}
      data-selected={selected || undefined}
      data-idle={!row.demand || undefined}
      aria-pressed={selected}
      onClick={select}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <Image
        src={resolveBlizzardIcon(row.icon ?? undefined)}
        fallbackSrc={resolveFallbackIcon(row.icon ?? undefined)}
        w={26}
        h={26}
        radius="sm"
        alt=""
        style={{ flexShrink: 0 }}
      />
      <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
        <WowheadLink itemId={row.itemId} itemLevel={row.itemLevel ?? undefined}>
          <Text size="sm" fw={600} truncate style={{ color: getQualityColor(row.quality ?? 0) }}>
            {row.name}
          </Text>
        </WowheadLink>
        <Text size="xs" c="dimmed" truncate>
          {[
            row.slot ? t(`common:loot_catalog.slots.${row.slot}`) : null,
            row.itemLevel ? `ilvl ${row.itemLevel}` : null,
            received > 0 ? t('wishlist:loot.received', { count: received }) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </Stack>
      <UnconfirmedLootIcon unconfirmed={row.unconfirmed} />
      <span
        className={classes.count}
        data-active={seeking > 0 || undefined}
        aria-label={t('wishlist:loot.seeking', { count: seeking })}
      >
        {seeking}
      </span>
    </div>
  );
}

/**
 * Volet « butin » (SIMS-128) : raids, boss avec le nombre de vœux en attente,
 * et objets du boss choisi. Choisir un boss ou un objet filtre le roster.
 */
export function LootPanel({
  raids,
  raidId,
  onRaidChange,
  groups,
  selectedGroupKey,
  selectedItemId,
  onSelectGroup,
  onSelectItem,
  search,
  onSearchChange,
  onlySeeking,
  onOnlySeekingChange,
}: LootPanelProps) {
  const { t } = useTranslation(['wishlist', 'common']);
  const groupLabel = (group: LootDemandGroup) =>
    group.bossName ||
    (group.source
      ? t(`wishlist:drawer_flow.sources.${group.source}`)
      : t('wishlist:loot.other_sources'));
  // Une recherche déplie tous les boss qui ont un résultat.
  const searching = search.trim() !== '';

  return (
    <section className={`${classes.panel} ${classes.lootPanel}`}>
      <Stack gap="sm" p="md" pb="sm">
        <Text fw={700}>{t('wishlist:loot.panel_title')}</Text>
        {raids.length > 1 && (
          <SegmentedControl
            size="xs"
            fullWidth
            value={raidId == null ? ALL : String(raidId)}
            onChange={(value) => onRaidChange(value === ALL ? null : Number(value))}
            data={[
              { value: ALL, label: t('common:loot_catalog.all_raids') },
              ...raids.map((raid) => ({ value: String(raid.id), label: raid.name })),
            ]}
          />
        )}
        <TextInput
          size="xs"
          aria-label={t('common:loot_catalog.search')}
          placeholder={t('wishlist:loot.search_placeholder')}
          leftSection={<IconSearch size={14} />}
          value={search}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
        <Switch
          size="xs"
          label={t('wishlist:loot.only_seeking')}
          checked={onlySeeking}
          onChange={(event) => onOnlySeekingChange(event.currentTarget.checked)}
        />
      </Stack>

      <div className={classes.lootScroll}>
        {groups.length === 0 && (
          <Text size="sm" c="dimmed" ta="center" py="lg">
            {t('wishlist:loot.none')}
          </Text>
        )}
        {groups.map((group) => {
          const key = lootGroupKey(group);
          const selected = key === selectedGroupKey;
          const open = selected || searching;
          return (
            <div key={key}>
              <button
                type="button"
                className={classes.bossRow}
                data-selected={(selected && selectedItemId == null) || undefined}
                aria-expanded={open}
                onClick={() => onSelectGroup(key)}
              >
                {open ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                  <Text size="sm" fw={600} truncate>
                    {groupLabel(group)}
                  </Text>
                  <Text size="xs" c="dimmed" truncate>
                    {[group.raidName, t('common:loot_catalog.items', { count: group.rows.length })]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </Stack>
                <span
                  className={classes.count}
                  data-active={group.seeking > 0 || undefined}
                  aria-label={t('wishlist:loot.seeking', { count: group.seeking })}
                >
                  {group.seeking}
                </span>
              </button>
              {open && (
                <div className={classes.bossItems}>
                  {group.rows.map((row) => (
                    <ItemRow
                      key={row.itemId}
                      row={row}
                      selected={row.itemId === selectedItemId}
                      onSelect={() => onSelectItem(row.itemId, key)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
