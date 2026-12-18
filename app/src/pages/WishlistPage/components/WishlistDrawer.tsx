import {
  Badge,
  Box,
  Button,
  Center,
  Drawer,
  Group,
  Loader,
  ScrollArea,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconArrowRight,
  IconCheck,
  IconHeartPlus,
  IconSearch,
  IconShield,
  IconSword,
  IconTrash,
} from '@tabler/icons-react';
import { UnconfirmedLootIcon } from 'components/domain/loot/UnconfirmedLootIcon';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import { hasFeature } from 'config/gameVersions';
import { useAvailableItems } from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useRouteParams } from 'hooks/useRouteParams';
import { useSpecializationLabel } from 'hooks/useSpecializationLabel';
import { type MouseEvent, type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WishlistSlotData } from 'types/character.types';
import { getQualityColor } from 'utils/qualityColors';

import classes from '../WishlistPage.module.css';
import {
  candidateBosses,
  type CandidateGain,
  type ItemSource,
  rankCandidates,
} from '../wishlistPlan';
import { GainText, SlotIcon } from './WishlistSlotList';

/** Catégories d'objets, dans l'ordre du sélecteur (`items.source` côté serveur). */
const GEAR_SOURCES = ['raid', 'craft', 'pvp', 'other'] as const;
type GearSource = (typeof GEAR_SOURCES)[number];

/** Rôle visé par un objet (`items.role`), avec son icône et sa couleur. */
const ROLE_ICONS = {
  tank: { Icon: IconShield, color: 'var(--mantine-color-blue-4)' },
  healer: { Icon: IconHeartPlus, color: 'var(--mantine-color-teal-4)' },
  dps: { Icon: IconSword, color: 'var(--mantine-color-red-4)' },
} as const;
type ItemRole = keyof typeof ROLE_ICONS;

/**
 * Ensemble d'une pièce de set et spés visées (SIMS-161) : « Battleplate of
 * Glory · Protection », avec « Votre spé » quand elle vise celle du personnage.
 */
function TierSetLine({ item, specName }: { item: AvailableItem; specName?: string }) {
  const { t } = useTranslation('wishlist');
  const specializationLabel = useSpecializationLabel();
  if (!item.setName) return null;
  const specs = item.specs ?? [];
  const isOwnSpec = !!specName && specs.includes(specName);
  return (
    <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
      <Text size="xs" c="dimmed" truncate>
        {[item.setName, specs.map(specializationLabel).join(', ')].filter(Boolean).join(' · ')}
      </Text>
      {isOwnSpec && (
        <Badge
          size="xs"
          variant="light"
          color="teal"
          style={{ flexShrink: 0, textTransform: 'none' }}
        >
          {t('drawer_flow.own_spec')}
        </Badge>
      )}
    </Group>
  );
}

/** Icône du rôle auquel l'objet s'adresse ; rien pour un objet sans rôle connu. */
function RoleIcon({ role }: { role?: string | null }) {
  const { t } = useTranslation('wishlist');
  const config = role && role in ROLE_ICONS ? ROLE_ICONS[role as ItemRole] : null;
  if (!config) return null;
  const label = t(`drawer_flow.roles.${role}`);
  return (
    <Tooltip label={label} withArrow zIndex={1300}>
      <Box
        component="span"
        role="img"
        aria-label={label}
        style={{ display: 'flex', flexShrink: 0, color: config.color }}
      >
        <config.Icon size={18} stroke={1.75} />
      </Box>
    </Tooltip>
  );
}

interface AvailableItem {
  id: number;
  icon: string;
  name: string;
  quality: number;
  itemLevel: number;
  bossName?: string | null;
  /** Raid du boss (WoW Forever : plusieurs raids dans la même portée). */
  raidName?: string | null;
  /** Pièce de set obtenue par un jeton (WoW Forever : échange par quête). */
  isToken?: boolean;
  /** Jeton qui donne la pièce (WoW Forever, SIMS-161). */
  tokenName?: string | null;
  /** Ensemble de la pièce et spécialisations visées (noms anglais, SIMS-161). */
  setName?: string | null;
  specs?: string[];
  /** Rôle visé d'après les statistiques (tank, healer, dps) ; WoW Forever. */
  role?: string | null;
  /** Une seule source attribue l'objet à son boss : en attente de confirmation. */
  unconfirmed?: boolean;
}

interface WishlistDrawerProps {
  slot: string;
  slotLabel: string;
  /** Progression de la wishlist, rappelée sous le titre (« 4 / 16 »). */
  progress: { filled: number; total: number };
  wish?: WishlistSlotData;
  onClose: () => void;
  /** Enregistre l'objet choisi ; résolue une fois la wishlist à jour. */
  onSelect: (itemId: number) => Promise<boolean>;
  onRemove: () => void;
  querySlot?: string;
  classId?: number;
  specName?: string;
  isSaving?: boolean;
  /** Gains simulés par objet (SIMS-205) ; vide : candidats triés par nom. */
  sourceIndex: Map<number, ItemSource>;
  showGains: boolean;
  difficultyLabel: string;
  itemLevel?: number;
  /** Bloc de la wishlist enrichie (état du BiS choisi : SIMS-205). */
  insights?: ReactNode;
  /** Prochain emplacement vide ; `null` quand tout est renseigné. */
  nextSlot: { slot: string; label: string } | null;
  onNext: (slot: string) => void;
}

/**
 * Tiroir de choix d'un emplacement (SIMS-250) : vœu actuel, candidats triés par
 * gain simulé et filtrables par boss, puis « Suivant » vers le prochain
 * emplacement vide.
 */
export function WishlistDrawer(props: WishlistDrawerProps) {
  const { slot, slotLabel, progress, onClose } = props;
  const { t } = useTranslation('wishlist');
  const isMobile = useMediaQuery('(max-width: 48em)');

  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size={isMobile ? '100%' : 520}
      padding="md"
      overlayProps={{ backgroundOpacity: 0.35 }}
      classNames={{ content: classes.page }}
      title={
        <Stack gap={0}>
          <Text fw={700} size="lg">
            {t('drawer.select_title', { slot: slotLabel })}
          </Text>
          <Text size="xs" c="dimmed">
            {t('drawer_flow.progress', { filled: progress.filled, total: progress.total })}
          </Text>
        </Stack>
      }
      styles={{
        content: { display: 'flex', flexDirection: 'column' },
        body: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' },
      }}
    >
      {/* La clé remet recherche, filtre et confirmation à zéro à chaque emplacement. */}
      <DrawerBody key={slot} {...props} />
    </Drawer>
  );
}

function DrawerBody({
  slot,
  wish,
  onClose,
  onSelect,
  onRemove,
  querySlot,
  classId,
  specName,
  isSaving = false,
  sourceIndex,
  showGains,
  difficultyLabel,
  itemLevel,
  insights,
  nextSlot,
  onNext,
}: WishlistDrawerProps) {
  const { t } = useTranslation('wishlist');
  const { extension, season } = useRouteParams();
  const [search, setSearch] = useState('');
  const [boss, setBoss] = useState<string | null>(null);
  const [chosen, setChosen] = useState(false);
  // Équipement hors raid (WoW Forever) : le joueur choisit d'abord la catégorie.
  const hasGearSources = hasFeature(useGameVersion(), 'gearSources');
  const [source, setSource] = useState<GearSource>('raid');

  const { data: availableItems, isLoading } = useAvailableItems(
    extension,
    season,
    querySlot || slot,
    classId,
    specName,
    hasGearSources ? source : undefined,
  );
  const items = useMemo(() => (availableItems ?? []) as AvailableItem[], [availableItems]);

  const gains = useMemo(() => {
    const map = new Map<number, CandidateGain>();
    if (!showGains) return map;
    for (const item of items) {
      const source = sourceIndex.get(item.id);
      if (source) map.set(item.id, source);
    }
    return map;
  }, [items, showGains, sourceIndex]);

  const bosses = useMemo(() => candidateBosses(items), [items]);
  const candidates = useMemo(
    () => rankCandidates(items, gains, { search, boss }),
    [items, gains, search, boss],
  );
  const currentId = wish?.itemId != null ? Number(wish.itemId) : null;
  const hasWish = currentId != null;

  const choose = async (itemId: number) => {
    if (isSaving) return;
    const saved = await onSelect(itemId);
    if (saved) setChosen(true);
  };

  const preventWowhead = (event: MouseEvent) => event.preventDefault();

  return (
    <Stack gap="md" style={{ flex: 1, minHeight: 0 }}>
      <Box className={classes.bossCard} p="sm">
        <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: '0.06em' }}>
          {t('drawer_flow.current_title')}
        </Text>
        {hasWish ? (
          <Group gap="sm" wrap="nowrap">
            <SlotIcon
              icon={wish?.icon}
              quality={wish?.quality}
              itemId={currentId}
              itemLevel={itemLevel}
            />
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
              <Text
                size="sm"
                fw={600}
                truncate
                style={{ color: getQualityColor(wish?.quality ?? 4) }}
              >
                {wish?.itemName ?? `#${currentId}`}
              </Text>
              <Text size="xs" c="dimmed" truncate>
                {sourceIndex.get(currentId)?.bossName ?? t('list.other_source')}
              </Text>
            </Stack>
            <Button
              size="xs"
              variant="subtle"
              color="red"
              leftSection={<IconTrash size={14} />}
              onClick={onRemove}
              disabled={isSaving}
            >
              {t('drawer.remove_btn')}
            </Button>
          </Group>
        ) : (
          <Text size="sm" c="dimmed">
            {t('drawer_flow.current_none')}
          </Text>
        )}
        {hasWish && insights}
        {chosen && (
          <Group gap={6} c="teal.4">
            <IconCheck size={14} />
            <Text size="xs" c="teal.4">
              {t('drawer_flow.chosen')}
            </Text>
          </Group>
        )}
      </Box>

      <Stack gap={6}>
        {hasGearSources && (
          <SegmentedControl
            size="xs"
            fullWidth
            aria-label={t('drawer_flow.source_label')}
            value={source}
            onChange={(value) => {
              setSource(value as GearSource);
              setBoss(null);
            }}
            data={GEAR_SOURCES.map((value) => ({
              value,
              label: t(`drawer_flow.sources.${value}`),
            }))}
          />
        )}
        {hasGearSources && source === 'other' && (
          <Text size="xs" c="dimmed">
            {t('drawer_flow.other_hint')}
          </Text>
        )}
        <Group justify="space-between" align="baseline">
          <Text size="sm" fw={600}>
            {t('drawer_flow.candidates_title')}
          </Text>
          <Text size="xs" c="dimmed">
            {showGains
              ? t('drawer_flow.sorted_by_gain', { difficulty: difficultyLabel })
              : t('drawer_flow.sorted_by_level')}
          </Text>
        </Group>
        <Group gap="xs" wrap="wrap" align="flex-end">
          <TextInput
            placeholder={t('drawer.search_placeholder')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            style={{ flex: '1 1 200px' }}
          />
          {bosses.length > 1 && (
            <Select
              style={{ flex: '1 1 160px' }}
              maw={220}
              clearable
              placeholder={t('drawer_flow.all_bosses')}
              aria-label={t('drawer_flow.boss_filter')}
              data={bosses}
              value={boss}
              onChange={setBoss}
              comboboxProps={{ zIndex: 1300 }}
            />
          )}
        </Group>
      </Stack>

      {isLoading ? (
        <Center py="xl" style={{ flex: 1 }}>
          <Loader />
        </Center>
      ) : (
        <ScrollArea style={{ flex: 1, minHeight: 0 }} offsetScrollbars>
          <Stack gap={6}>
            {candidates.map((item) => {
              const gain = gains.get(item.id);
              const isCurrent = item.id === currentId;
              // Sans palier de difficulté (WoW Forever), le niveau propre de l'objet.
              const ilvl = itemLevel ?? item.itemLevel;
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  className={classes.candidate}
                  data-current={isCurrent || undefined}
                  data-disabled={isSaving || undefined}
                  aria-disabled={isSaving || undefined}
                  aria-pressed={isCurrent}
                  onClick={(event) => {
                    preventWowhead(event);
                    if (!isCurrent) choose(item.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    if (!isCurrent) choose(item.id);
                  }}
                >
                  <SlotIcon
                    icon={item.icon}
                    quality={item.quality}
                    itemId={item.id}
                    itemLevel={ilvl}
                    size={36}
                  />
                  <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                    <WowheadLink itemId={item.id} itemLevel={ilvl}>
                      <Text
                        size="sm"
                        fw={600}
                        truncate
                        style={{ color: getQualityColor(item.quality) }}
                      >
                        {item.name}
                      </Text>
                    </WowheadLink>
                    <Text size="xs" c="dimmed" truncate>
                      {[
                        item.isToken ? (item.tokenName ?? t('drawer_flow.tier_token')) : null,
                        item.bossName,
                        item.raidName,
                        ilvl ? `ilvl ${ilvl}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                    <TierSetLine item={item} specName={specName} />
                  </Stack>
                  {isCurrent && (
                    <Badge
                      size="sm"
                      variant="light"
                      color="brand"
                      style={{ flexShrink: 0, textTransform: 'none' }}
                    >
                      {t('drawer_flow.current_badge')}
                    </Badge>
                  )}
                  <UnconfirmedLootIcon unconfirmed={item.unconfirmed} size={18} />
                  <RoleIcon role={item.role} />
                  {showGains && (
                    <Box style={{ flexShrink: 0 }}>
                      <GainText gain={gain?.hasSimData ? (gain.dpsGain ?? null) : null} />
                    </Box>
                  )}
                </div>
              );
            })}
            {candidates.length === 0 && (
              <Text size="sm" c="dimmed" ta="center" py="xl">
                {t('drawer.no_items')}
              </Text>
            )}
          </Stack>
        </ScrollArea>
      )}

      <Group
        justify="space-between"
        gap="xs"
        pt="xs"
        style={{ borderTop: '1px solid var(--mantine-color-dark-5)' }}
      >
        <Text size="xs" c="dimmed">
          {nextSlot ? null : t('drawer_flow.all_filled')}
        </Text>
        {nextSlot ? (
          <Button
            variant={chosen ? 'filled' : 'default'}
            rightSection={<IconArrowRight size={16} />}
            onClick={() => onNext(nextSlot.slot)}
          >
            {t('drawer_flow.next_btn', { slot: nextSlot.label })}
          </Button>
        ) : (
          <Button variant={chosen ? 'filled' : 'default'} onClick={onClose}>
            {t('drawer_flow.done_btn')}
          </Button>
        )}
      </Group>
    </Stack>
  );
}
