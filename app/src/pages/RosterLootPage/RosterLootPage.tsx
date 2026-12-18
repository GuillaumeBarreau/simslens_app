import {
  Button,
  Center,
  Container,
  Grid,
  Group,
  Loader,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconListDetails, IconSearch, IconX } from '@tabler/icons-react';
import { getGameVersion, hasFeature } from 'config/gameVersions';
import { filterByRoster, useActiveRoster, useAuth } from 'contexts';
import { useBosses, useCharacters, useRaids, useUserRealm } from 'hooks/queries';
import { useRosterWishlists } from 'hooks/queries/useCharacterQueries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useRouteParams } from 'hooks/useRouteParams';
import {
  buildCatalog,
  type CatalogBoss,
  type CatalogRaid,
} from 'pages/LootCatalogPage/lootCatalog';
import {
  buildItemDemand,
  buildLootDemand,
  buildRosterMembers,
  lootGroupKey,
  matchMembers,
  type MemberMatch,
  type RosterWish,
  summarizeRosterLoot,
} from 'pages/WishlistPage/rosterLoot';
import wishlistClasses from 'pages/WishlistPage/WishlistPage.module.css';
import { getWishlistProgress } from 'pages/WishlistPage/wishlistPlan';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getItemLevelForDifficulty } from 'utils/getItemLevelForDifficulty';

import { LootPanel } from './components/LootPanel';
import { MemberList } from './components/MemberList';
import classes from './RosterLootPage.module.css';

type SortKey = 'class' | 'completion' | 'name';
const SORTS: SortKey[] = ['class', 'completion', 'name'];

/**
 * Butin du roster (SIMS-122, refonte SIMS-128) : à gauche le butin (raids,
 * boss, objets, avec le nombre de personnages qui les cherchent), à droite tout
 * le roster. Choisir un boss ou un objet ne garde que les personnages qui le
 * veulent ; la sélection est dans l'URL (`?boss=` et `?item=`).
 */
export default function RosterLootPage() {
  const { t } = useTranslation(['wishlist', 'common']);
  const { guild, extension, season } = useRouteParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const gameVersion = useGameVersion();
  const extraWeaponSlots = getGameVersion(gameVersion).extraWeaponSlots;
  // Sans paliers d'amélioration (WoW Forever), chaque objet garde son propre niveau.
  const itemLevel = hasFeature(gameVersion, 'upgradeTracks')
    ? getItemLevelForDifficulty('mythic', extension, season)
    : undefined;

  const { data: raids = [], isLoading: raidsLoading } = useRaids(extension, season);
  const { data: bosses = [], isLoading: bossesLoading } = useBosses(extension, season);
  const { data: wishlists, isLoading: wishesLoading } = useRosterWishlists('eu', guild!);
  // Les personnages sans wishlist figurent aussi dans le roster : ceux de la
  // guilde seulement (sans identifiant, l'API renvoie toutes les guildes).
  const { data: realm } = useUserRealm(user?.id ? String(user.id) : null);
  const realmId = realm?.id;
  const { data: characters } = useCharacters(realmId, { enabled: realmId != null });

  const [raidId, setRaidId] = useState<number | null>(null);
  const [lootSearch, setLootSearch] = useState('');
  const [onlySeeking, setOnlySeeking] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('class');

  const selectedGroupKey = searchParams.get('boss');
  const selectedItemId = Number(searchParams.get('item')) || null;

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
  // Roster choisi dans la navbar (SIMS-159) : la demande ne compte que ses personnages.
  const { activeRosterId } = useActiveRoster();
  const wishes = useMemo(
    () =>
      filterByRoster(
        (wishlists ?? []) as RosterWish[],
        activeRosterId,
        (w) => w.character.rosterId,
      ),
    [wishlists, activeRosterId],
  );
  const demand = useMemo(() => buildItemDemand(wishes), [wishes]);

  const members = useMemo(
    () =>
      buildRosterMembers(
        wishes,
        filterByRoster(
          (characters ?? []).filter(
            (c) => c.realmId === realmId && c.status === 'approved' && !c.archived,
          ),
          activeRosterId,
          (c) => c.rosterId,
        ),
      ),
    [wishes, characters, realmId, activeRosterId],
  );
  const summary = useMemo(() => summarizeRosterLoot(members), [members]);

  // Tout le butin, hors filtres du volet : la sélection ne dépend pas de la recherche.
  const allGroups = useMemo(() => buildLootDemand(catalog, wishes), [catalog, wishes]);
  const groups = useMemo(
    () => buildLootDemand(catalog, wishes, { raidId, search: lootSearch, onlySeeking }),
    [catalog, wishes, raidId, lootSearch, onlySeeking],
  );

  const selectedGroup = allGroups.find((group) => lootGroupKey(group) === selectedGroupKey);
  const selectedRow = selectedItemId
    ? allGroups.flatMap((group) => group.rows).find((row) => row.itemId === selectedItemId)
    : undefined;
  const selectedItemIds = useMemo(() => {
    if (selectedItemId) return new Set([selectedItemId]);
    if (selectedGroup) return new Set(selectedGroup.rows.map((row) => row.itemId));
    return null;
  }, [selectedItemId, selectedGroup]);

  const visible = useMemo<MemberMatch[]>(() => {
    const query = memberSearch.trim().toLowerCase();
    const list = matchMembers(members, selectedItemIds).filter(
      ({ member }) => !query || member.character.name.toLowerCase().includes(query),
    );
    // Avec une sélection, l'ordre est celui de la demande (matchMembers).
    if (selectedItemIds) return list;
    const filled = (match: MemberMatch) =>
      getWishlistProgress(match.member.character.class, match.member.itemsBySlot, extraWeaponSlots)
        .filled;
    return list.sort((a, b) => {
      if (sort === 'completion' && filled(a) !== filled(b)) return filled(b) - filled(a);
      if (sort === 'class') {
        const byClass = (a.member.character.class || '').localeCompare(
          b.member.character.class || '',
        );
        if (byClass !== 0) return byClass;
      }
      return a.member.character.name.localeCompare(b.member.character.name);
    });
  }, [members, selectedItemIds, memberSearch, sort, extraWeaponSlots]);

  const select = (boss: string | null, item: number | null) => {
    const next = new URLSearchParams(searchParams);
    if (boss) next.set('boss', boss);
    else next.delete('boss');
    if (item) next.set('item', String(item));
    else next.delete('item');
    setSearchParams(next, { replace: true });
  };
  // Le même boss, ou le même objet, une seconde fois : retour à la sélection du dessus.
  const selectGroup = (key: string) =>
    select(key === selectedGroupKey && !selectedItemId ? null : key, null);
  const selectItem = (itemId: number, groupKey?: string) => {
    const key =
      groupKey ??
      allGroups
        .map((group) => ({ group, key: lootGroupKey(group) }))
        .find(({ group }) => group.rows.some((row) => row.itemId === itemId))?.key ??
      null;
    select(key, itemId === selectedItemId ? null : itemId);
  };

  const groupLabel = selectedGroup
    ? selectedGroup.bossName ||
      (selectedGroup.source
        ? t(`wishlist:drawer_flow.sources.${selectedGroup.source}`)
        : t('wishlist:loot.other_sources'))
    : null;
  const selectedDemand = selectedItemId ? demand.get(selectedItemId) : undefined;

  if (raidsLoading || bossesLoading || wishesLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  const stats = [
    { label: t('wishlist:loot.stats.members'), value: String(summary.members) },
    {
      label: t('wishlist:loot.stats.with_wishlist'),
      value: `${summary.withWishlist} / ${summary.members}`,
    },
    { label: t('wishlist:loot.stats.items_sought'), value: String(summary.itemsSought) },
    { label: t('wishlist:loot.stats.wishes_pending'), value: String(summary.wishesPending) },
  ];

  return (
    // Les couleurs sont celles de la page Wishlist (variables de `.page`).
    <Container size="xl" py="xl" className={wishlistClasses.page}>
      <Stack gap="lg">
        <Group gap="sm">
          <ThemeIcon size={40} radius="md" variant="light" color="brand.5">
            <IconListDetails size={22} />
          </ThemeIcon>
          <div>
            <Title order={2}>{t('common:navigation.roster_loot')}</Title>
            <Text c="dimmed" size="sm">
              {t('common:navigation.roster_loot_desc')}
            </Text>
          </div>
        </Group>

        <Group gap="sm" align="stretch">
          {stats.map((stat) => (
            <div key={stat.label} className={classes.stat}>
              <Text size="xs" c="dimmed">
                {stat.label}
              </Text>
              <div className={classes.statValue}>{stat.value}</div>
            </div>
          ))}
        </Group>

        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, md: 4 }}>
            <LootPanel
              raids={orderedRaids}
              raidId={raidId}
              onRaidChange={setRaidId}
              groups={groups}
              selectedGroupKey={selectedGroupKey}
              selectedItemId={selectedItemId}
              onSelectGroup={selectGroup}
              onSelectItem={selectItem}
              search={lootSearch}
              onSearchChange={setLootSearch}
              onlySeeking={onlySeeking}
              onOnlySeekingChange={setOnlySeeking}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 8 }}>
            <Stack gap="md" p={{ base: 'sm', sm: 'lg' }} className={classes.panel}>
              <Group justify="space-between" gap="sm">
                <Text fw={700}>{t('wishlist:loot.roster_title')}</Text>
                <Text size="xs" c="dimmed">
                  {t('wishlist:loot.shown', { count: visible.length, total: members.length })}
                </Text>
              </Group>

              {selectedItemIds ? (
                <div className={classes.selection} role="status">
                  <Text size="sm" style={{ minWidth: 0 }}>
                    <Text span fw={700}>
                      {selectedItemId ? (selectedRow?.name ?? `#${selectedItemId}`) : groupLabel}
                    </Text>
                    {selectedItemId && groupLabel ? ` (${groupLabel})` : ''}
                    {' · '}
                    {selectedItemId
                      ? t('wishlist:roster.highlight_summary', {
                          seeking: selectedDemand?.seeking ?? 0,
                          received: selectedDemand?.received ?? 0,
                        })
                      : t('wishlist:loot.selection_boss', { count: selectedItemIds.size })}
                  </Text>
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="gray"
                    ml="auto"
                    leftSection={<IconX size={14} />}
                    onClick={() => select(null, null)}
                  >
                    {t('wishlist:loot.clear')}
                  </Button>
                </div>
              ) : (
                <Text size="sm" c="dimmed">
                  {t('wishlist:loot.select_hint')}
                </Text>
              )}

              <Group gap="sm" wrap="wrap" align="center">
                <TextInput
                  aria-label={t('wishlist:roster.search_placeholder')}
                  placeholder={t('wishlist:roster.search_placeholder')}
                  leftSection={<IconSearch size={16} />}
                  value={memberSearch}
                  onChange={(event) => setMemberSearch(event.currentTarget.value)}
                  style={{ flex: '1 1 220px' }}
                  maw={320}
                />
                {!selectedItemIds && (
                  <Group gap={8} wrap="nowrap" align="center">
                    <Text size="xs" c="dimmed">
                      {t('wishlist:roster.sort_label')}
                    </Text>
                    <SegmentedControl
                      size="xs"
                      value={sort}
                      onChange={(value) => setSort(value as SortKey)}
                      data={SORTS.map((value) => ({
                        value,
                        label: t(`wishlist:roster.sort.${value}`),
                      }))}
                    />
                  </Group>
                )}
              </Group>

              {visible.length === 0 ? (
                <Text size="sm" c="dimmed" ta="center" py="xl">
                  {t(
                    members.length === 0
                      ? 'wishlist:roster.empty'
                      : selectedItemIds && !memberSearch.trim()
                        ? 'wishlist:loot.no_member'
                        : 'wishlist:roster.no_match',
                  )}
                </Text>
              ) : (
                <MemberList
                  matches={visible}
                  selectedItemIds={selectedItemIds}
                  demand={demand}
                  extraWeaponSlots={extraWeaponSlots}
                  itemLevel={itemLevel}
                  ownCharacterIds={(user?.linkedCharacters ?? []).map((c) => c.id)}
                  onSelectItem={(itemId) => selectItem(itemId)}
                  onViewWishlist={(characterId) =>
                    navigate(`/${guild}/${extension}/wishlist?characterId=${characterId}`)
                  }
                />
              )}
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </Container>
  );
}
