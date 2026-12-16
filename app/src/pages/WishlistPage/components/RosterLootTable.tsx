import {
  ActionIcon,
  Badge,
  Box,
  Center,
  Group,
  Image,
  Loader,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconCheck, IconSearch, IconSwords, IconUsersGroup } from '@tabler/icons-react';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import { useBosses, useRaids } from 'hooks/queries';
import { useRosterWishlists } from 'hooks/queries/useCharacterQueries';
import { useRouteParams } from 'hooks/useRouteParams';
import {
  buildCatalog,
  CATALOG_SLOTS,
  type CatalogBoss,
  type CatalogRaid,
  type CatalogSlot,
} from 'pages/LootCatalogPage/lootCatalog';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { normalizeClass } from 'utils';
import { getQualityColor } from 'utils/qualityColors';
import { resolveBlizzardIcon, resolveFallbackIcon } from 'utils/resolveIconPath';

import { CLASS_COLORS } from '../../../constants/classes';
import { buildLootDemand, type ItemWisher, type RosterWish } from '../rosterLoot';
import classes from '../WishlistPage.module.css';

const ALL = 'all';

interface RosterLootTableProps {
  region: string;
  realm: string;
  /** Ouvre la vue roster avec cet objet mis en avant. */
  onShowInRoster: (itemId: number) => void;
  /** Titre et description au-dessus du tableau ; à couper quand la page les porte déjà. */
  withHeading?: boolean;
}

function Wisher({ wisher }: { wisher: ItemWisher }) {
  const { t } = useTranslation('wishlist');
  const badge = (
    <Badge
      variant="default"
      size="md"
      className={classes.lootWisher}
      data-received={wisher.received || undefined}
      leftSection={wisher.received ? <IconCheck size={12} /> : undefined}
    >
      <span style={{ color: CLASS_COLORS[normalizeClass(wisher.characterClass)] }}>
        {wisher.name}
      </span>
    </Badge>
  );
  return wisher.received ? (
    <Tooltip label={t('loot.received_hint', { name: wisher.name })} withArrow>
      {badge}
    </Tooltip>
  ) : (
    badge
  );
}

/**
 * Vue « butin » des wishlists du roster (SIMS-035) : les boss et leurs objets,
 * avec pour chacun les personnages qui le veulent et ceux qui le cherchent
 * encore. Les objets les plus demandés sont en tête de chaque boss.
 */
export function RosterLootTable({
  region,
  realm,
  onShowInRoster,
  withHeading = true,
}: RosterLootTableProps) {
  const { t } = useTranslation(['wishlist', 'common']);
  const { extension, season } = useRouteParams();
  const { data: raids = [], isLoading: raidsLoading } = useRaids(extension, season);
  const { data: bosses = [], isLoading: bossesLoading } = useBosses(extension, season);
  const { data: wishlists, isLoading: wishesLoading } = useRosterWishlists(region, realm);

  const [raidId, setRaidId] = useState<string>(ALL);
  const [bossId, setBossId] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [onlySeeking, setOnlySeeking] = useState(true);

  const catalogRaids = raids as unknown as CatalogRaid[];
  const orderedRaids = useMemo(
    () =>
      [...catalogRaids].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name),
      ),
    [catalogRaids],
  );
  const catalog = useMemo(
    () => buildCatalog(catalogRaids, bosses as unknown as CatalogBoss[]),
    [catalogRaids, bosses],
  );
  const wishes = useMemo(() => (wishlists ?? []) as RosterWish[], [wishlists]);

  const selectedRaid = raidId === ALL ? null : Number(raidId);
  const bossOptions = useMemo(() => {
    const seen = new Map<number, string>();
    for (const entry of catalog) {
      if (selectedRaid == null || entry.raidId === selectedRaid) {
        seen.set(entry.bossId, entry.bossName);
      }
    }
    return [...seen].map(([value, label]) => ({ value: String(value), label }));
  }, [catalog, selectedRaid]);

  const groups = useMemo(
    () =>
      buildLootDemand(catalog, wishes, {
        raidId: selectedRaid,
        bossId: bossId ? Number(bossId) : null,
        slot: (slot as CatalogSlot | null) ?? null,
        search,
        onlySeeking,
      }),
    [catalog, wishes, selectedRaid, bossId, slot, search, onlySeeking],
  );

  if (raidsLoading || bossesLoading || wishesLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  return (
    <Box component="section" className={classes.section} p={{ base: 'sm', sm: 'lg' }}>
      {withHeading && (
        <Group gap="sm" wrap="nowrap" mb="md" style={{ minWidth: 0 }}>
          <IconSwords size={20} stroke={1.5} style={{ flexShrink: 0 }} />
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={700}>{t('wishlist:loot.title')}</Text>
            <Text size="xs" c="dimmed">
              {t('wishlist:loot.description')}
            </Text>
          </Stack>
        </Group>
      )}

      <Stack gap="md">
        {orderedRaids.length > 1 && (
          <SegmentedControl
            size="xs"
            value={raidId}
            onChange={(value) => {
              setRaidId(value);
              setBossId(null);
            }}
            data={[
              { value: ALL, label: t('common:loot_catalog.all_raids') },
              ...orderedRaids.map((raid) => ({ value: String(raid.id), label: raid.name })),
            ]}
            style={{ alignSelf: 'flex-start', maxWidth: '100%', overflowX: 'auto' }}
          />
        )}

        <Group gap="sm" align="flex-end" wrap="wrap">
          <TextInput
            label={t('common:loot_catalog.search')}
            placeholder={t('wishlist:loot.search_placeholder')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            w={260}
          />
          <Select
            label={t('common:loot_catalog.boss')}
            placeholder={t('common:loot_catalog.all_bosses')}
            data={bossOptions}
            value={bossId}
            onChange={setBossId}
            clearable
            searchable
            w={220}
          />
          <Select
            label={t('common:loot_catalog.slot')}
            placeholder={t('common:loot_catalog.all_slots')}
            data={CATALOG_SLOTS.map((value) => ({
              value,
              label: t(`common:loot_catalog.slots.${value}`),
            }))}
            value={slot}
            onChange={setSlot}
            clearable
            w={200}
          />
          <Switch
            label={t('wishlist:loot.only_seeking')}
            checked={onlySeeking}
            onChange={(event) => setOnlySeeking(event.currentTarget.checked)}
            mb={6}
          />
        </Group>

        {groups.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" py="xl">
            {t(wishes.length === 0 ? 'wishlist:roster.empty' : 'wishlist:loot.none')}
          </Text>
        ) : (
          groups.map((group) => (
            <div key={group.bossId ?? `source-${group.source ?? 'none'}`}>
              <Group gap="xs" mb={6} wrap="wrap">
                <Text fw={700}>
                  {group.bossName ||
                    (group.source
                      ? t(`wishlist:drawer_flow.sources.${group.source}`)
                      : t('wishlist:loot.other_sources'))}
                </Text>
                {group.raidName && (
                  <Text size="xs" c="dimmed">
                    {group.raidName}
                  </Text>
                )}
                {group.seeking > 0 && (
                  <Badge size="sm" variant="light" color="brand">
                    {t('wishlist:loot.seeking', { count: group.seeking })}
                  </Badge>
                )}
              </Group>
              <Table.ScrollContainer minWidth={560}>
                <Table verticalSpacing={6} highlightOnHover>
                  <Table.Tbody>
                    {group.rows.map((row) => (
                      <Table.Tr key={row.itemId}>
                        <Table.Td w={300}>
                          <Group gap="sm" wrap="nowrap">
                            <Image
                              src={resolveBlizzardIcon(row.icon ?? undefined)}
                              fallbackSrc={resolveFallbackIcon(row.icon ?? undefined)}
                              w={28}
                              h={28}
                              radius="sm"
                              alt=""
                            />
                            <Stack gap={0} style={{ minWidth: 0 }}>
                              <WowheadLink
                                itemId={row.itemId}
                                itemLevel={row.itemLevel ?? undefined}
                              >
                                <Text
                                  size="sm"
                                  fw={600}
                                  c={getQualityColor(row.quality ?? 0)}
                                  truncate
                                >
                                  {row.name}
                                </Text>
                              </WowheadLink>
                              {row.slot && (
                                <Text size="xs" c="dimmed">
                                  {t(`common:loot_catalog.slots.${row.slot}`)}
                                </Text>
                              )}
                            </Stack>
                          </Group>
                        </Table.Td>
                        <Table.Td w={120}>
                          {row.demand ? (
                            <Stack gap={0}>
                              <Text
                                size="sm"
                                fw={700}
                                style={{ fontVariantNumeric: 'tabular-nums' }}
                              >
                                {t('wishlist:loot.seeking', { count: row.demand.seeking })}
                              </Text>
                              {row.demand.received > 0 && (
                                <Text size="xs" c="dimmed">
                                  {t('wishlist:loot.received', { count: row.demand.received })}
                                </Text>
                              )}
                            </Stack>
                          ) : (
                            <Text size="sm" c="dimmed">
                              {t('wishlist:loot.nobody')}
                            </Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          <Group gap={6} wrap="wrap">
                            {(row.demand?.wishers ?? []).map((wisher) => (
                              <Wisher key={wisher.characterId} wisher={wisher} />
                            ))}
                          </Group>
                        </Table.Td>
                        <Table.Td w={44}>
                          {row.demand && (
                            <Tooltip label={t('wishlist:loot.show_in_roster')} withArrow>
                              <ActionIcon
                                variant="subtle"
                                color="gray"
                                aria-label={t('wishlist:loot.show_in_roster')}
                                onClick={() => onShowInRoster(row.itemId)}
                              >
                                <IconUsersGroup size={18} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </div>
          ))
        )}
      </Stack>
    </Box>
  );
}
