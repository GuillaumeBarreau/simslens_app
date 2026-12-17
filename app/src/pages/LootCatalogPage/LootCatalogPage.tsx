import {
  Badge,
  Button,
  Card,
  Container,
  Group,
  Image,
  Loader,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconBooks, IconSearch, IconSkull } from '@tabler/icons-react';
import { EmptyState } from 'components/design-system/molecules';
import { UnconfirmedLootIcon } from 'components/domain/loot/UnconfirmedLootIcon';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import { classesOf, classOf } from 'config/gameVersions';
import { useBosses, useRaids } from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useRouteParams } from 'hooks/useRouteParams';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getQualityColor } from 'utils/qualityColors';
import { resolveBlizzardIcon, resolveFallbackIcon } from 'utils/resolveIconPath';

import {
  buildCatalog,
  CATALOG_SLOTS,
  type CatalogBoss,
  type CatalogEntry,
  type CatalogRaid,
  type CatalogSlot,
  classesInCatalog,
  filterCatalog,
  groupByBoss,
} from './lootCatalog';

const ALL = 'all';

function ItemRow({ entry }: { entry: CatalogEntry }) {
  const { t } = useTranslation(['common', 'roster']);
  const { item, slot, classIds } = entry;
  const gameVersion = useGameVersion();
  return (
    <Group gap="sm" wrap="nowrap" align="center">
      <Image
        src={resolveBlizzardIcon(item.icon)}
        fallbackSrc={resolveFallbackIcon(item.icon)}
        w={32}
        h={32}
        radius="sm"
        alt=""
      />
      <Stack gap={0} style={{ minWidth: 0, flex: 1 }}>
        <WowheadLink itemId={item.id} itemLevel={item.itemLevel ?? undefined}>
          <Text size="sm" fw={600} c={getQualityColor(item.quality)} truncate>
            {item.name}
          </Text>
        </WowheadLink>
        <Text size="xs" c="dimmed" truncate>
          {[
            t(`common:loot_catalog.slots.${slot}`),
            classIds
              ? classIds
                  .map((id) => classOf(gameVersion, id)?.key)
                  .filter(Boolean)
                  .map((key) => t(`roster:classes.${key}`))
                  .filter(Boolean)
                  .join(', ')
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </Stack>
      <UnconfirmedLootIcon unconfirmed={item.unconfirmed} />
      {item.itemLevel ? (
        <Badge variant="light" color="gray" size="sm">
          {t('common:loot_catalog.item_level', { level: item.itemLevel })}
        </Badge>
      ) : null}
    </Group>
  );
}

/**
 * Catalogue du butin (raids → boss → objets) de l'extension et de la saison de
 * l'URL. Sert Retail comme WoW Forever : les objets sont ceux que l'API renvoie
 * pour cette portée, liens et infobulles Wowhead dans l'environnement de la
 * version (voir WowheadLink). Les boss ont l'illustration par défaut.
 */
export default function LootCatalogPage() {
  const { t } = useTranslation(['common', 'roster']);
  const { extension, season } = useRouteParams();
  const gameVersion = useGameVersion();
  const { data: raids = [], isLoading: raidsLoading } = useRaids(extension, season);
  const { data: bosses = [], isLoading: bossesLoading } = useBosses(extension, season);

  const [raidId, setRaidId] = useState<string>(ALL);
  const [bossId, setBossId] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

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
  const classOptions = useMemo(
    () =>
      classesInCatalog(catalog, classesOf(gameVersion)).map(({ id, key }) => ({
        value: String(id),
        label: t(`roster:classes.${key}`),
      })),
    [catalog, gameVersion, t],
  );

  const filtered = filterCatalog(catalog, {
    raidId: selectedRaid,
    bossId: bossId ? Number(bossId) : null,
    slot: (slot as CatalogSlot | null) ?? null,
    playableClass: classId ? classOf(gameVersion, Number(classId)) : null,
    search,
  });
  const groups = groupByBoss(filtered);
  const hasFilters = raidId !== ALL || bossId || slot || classId || search;

  const resetFilters = () => {
    setRaidId(ALL);
    setBossId(null);
    setSlot(null);
    setClassId(null);
    setSearch('');
  };

  const raidLabel = (raid: CatalogRaid) =>
    raid.maxPlayers
      ? `${raid.name} · ${t('common:loot_catalog.players', { count: raid.maxPlayers })}`
      : raid.name;

  return (
    <Container size="xl" py="xl">
      <Stack gap="lg">
        <Group gap="sm">
          <ThemeIcon size={40} radius="md" variant="light" color="brand.5">
            <IconBooks size={22} />
          </ThemeIcon>
          <div>
            <Title order={2}>{t('common:loot_catalog.title')}</Title>
            <Text c="dimmed" size="sm">
              {t('common:loot_catalog.subtitle', { count: catalog.length })}
            </Text>
          </div>
        </Group>

        {orderedRaids.length > 1 && (
          <SegmentedControl
            value={raidId}
            onChange={(value) => {
              setRaidId(value);
              setBossId(null);
            }}
            data={[
              { value: ALL, label: t('common:loot_catalog.all_raids') },
              ...orderedRaids.map((raid) => ({ value: String(raid.id), label: raidLabel(raid) })),
            ]}
            style={{ alignSelf: 'flex-start', maxWidth: '100%', overflowX: 'auto' }}
          />
        )}

        <Group gap="sm" align="flex-end" wrap="wrap">
          <TextInput
            label={t('common:loot_catalog.search')}
            placeholder={t('common:loot_catalog.search_placeholder')}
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
          {classOptions.length > 0 && (
            <Select
              label={t('common:loot_catalog.class')}
              placeholder={t('common:loot_catalog.all_classes')}
              description={t('common:loot_catalog.class_help')}
              data={classOptions}
              value={classId}
              onChange={setClassId}
              clearable
              w={200}
            />
          )}
          {hasFilters && (
            <Button variant="subtle" color="gray" onClick={resetFilters}>
              {t('common:loot_catalog.reset')}
            </Button>
          )}
        </Group>

        {raidsLoading || bossesLoading ? (
          <Group justify="center" py="xl">
            <Loader />
          </Group>
        ) : groups.length === 0 ? (
          <EmptyState
            title={t(
              catalog.length === 0 ? 'common:loot_catalog.empty_title' : 'common:loot_catalog.none',
            )}
            description={t(
              catalog.length === 0
                ? 'common:loot_catalog.empty_description'
                : 'common:loot_catalog.none_description',
            )}
          />
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
            {groups.map((group) => (
              <Card key={group.bossId} withBorder radius="md" padding="md">
                <Group gap="sm" mb="sm" wrap="nowrap">
                  <ThemeIcon size={36} radius="xl" variant="light" color="gray">
                    <IconSkull size={20} />
                  </ThemeIcon>
                  <div style={{ minWidth: 0 }}>
                    <Text fw={700} truncate>
                      {group.bossName}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {group.raidName} ·{' '}
                      {t('common:loot_catalog.items', { count: group.entries.length })}
                    </Text>
                  </div>
                </Group>
                <Stack gap="xs">
                  {group.entries.map((entry) => (
                    <ItemRow key={entry.item.id} entry={entry} />
                  ))}
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </Container>
  );
}
