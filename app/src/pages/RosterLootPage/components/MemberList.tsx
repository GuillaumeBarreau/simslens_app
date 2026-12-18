import { ActionIcon, Avatar, Badge, Group, Stack, Text, Tooltip } from '@mantine/core';
import { IconCheck, IconEye } from '@tabler/icons-react';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import { useSpecializationLabel } from 'hooks/useSpecializationLabel';
import { SLOT_DETAILS } from 'pages/WishlistPage/constants';
import {
  type ItemDemand,
  lootKeyOf,
  type MemberMatch,
  type RosterWish,
} from 'pages/WishlistPage/rosterLoot';
import wishlistClasses from 'pages/WishlistPage/WishlistPage.module.css';
import {
  getSlotGroups,
  getSlotLabelKey,
  getWishlistProgress,
} from 'pages/WishlistPage/wishlistPlan';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getThumbnailUrl, normalizeClass } from 'utils';
import { getQualityColor } from 'utils/qualityColors';
import { resolveBlizzardIcon, resolveFallbackIcon } from 'utils/resolveIconPath';

import { CLASS_COLORS } from '../../../constants/classes';
import classes from '../RosterLootPage.module.css';

interface MemberListProps {
  matches: MemberMatch[];
  /** Objets de la sélection (un objet, ou le butin d'un boss) ; null sans sélection. */
  selectedItemIds: Set<number> | null;
  demand: Map<number, ItemDemand>;
  /** Emplacements d'arme propres à la version du jeu (WoW Forever : distance). */
  extraWeaponSlots: string[];
  /** Niveau d'objet des infobulles, pour les versions à paliers d'amélioration. */
  itemLevel?: number;
  ownCharacterIds: number[];
  onSelectItem: (itemId: number) => void;
  onViewWishlist: (characterId: number) => void;
}

/**
 * Icône en fond, avec le CDN de secours dessous : il apparaît quand Blizzard
 * ne sert pas (encore) l'icône.
 */
function iconBackground(icon?: string | null): CSSProperties {
  if (!icon) return {};
  return {
    backgroundImage: `url(${resolveBlizzardIcon(icon)}), url(${resolveFallbackIcon(icon)})`,
  };
}

/** Clic ou clavier sur un élément `role="button"` qui contient un lien Wowhead. */
function pressable(action: () => void) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      action();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        action();
      }
    },
  };
}

/**
 * Volet « roster » (SIMS-128, carte revue SIMS-134) : une carte par personnage.
 * Avec une sélection, ses objets concernés en clair (icône, nom, emplacement) ;
 * sans sélection, toute sa wishlist en icônes. Cliquer un objet le choisit.
 */
export function MemberList({
  matches,
  selectedItemIds,
  demand,
  extraWeaponSlots,
  itemLevel,
  ownCharacterIds,
  onSelectItem,
  onViewWishlist,
}: MemberListProps) {
  const { t } = useTranslation('wishlist');
  const specializationLabel = useSpecializationLabel();
  const slotLabel = (slot: string, characterClass?: string) =>
    t(getSlotLabelKey(slot, characterClass), { defaultValue: SLOT_DETAILS[slot]?.label ?? slot });

  return (
    <div className={classes.members}>
      {matches.map(({ member, matchedSlots, seeking, received }) => {
        const { character, itemsBySlot } = member;
        const hasWishlist = Object.keys(itemsBySlot).length > 0;
        const progress = getWishlistProgress(character.class, itemsBySlot, extraWeaponSlots);
        const classColor = CLASS_COLORS[normalizeClass(character.class)];
        const subtitle = [
          character.spec ? specializationLabel(character.spec) : null,
          // Sans sélection, la complétion reste en mention discrète.
          selectedItemIds == null && hasWishlist
            ? t('page.progress_value', { filled: progress.filled, total: progress.total })
            : null,
        ]
          .filter(Boolean)
          .join(' · ');

        // Objets de la sélection : un par objet, même souhaité dans deux emplacements.
        const selectedWishes = new Map<number, { wish: RosterWish; slot: string }>();
        for (const slot of matchedSlots) {
          const wish = itemsBySlot[slot];
          const known = selectedWishes.get(wish.itemId);
          if (!known) selectedWishes.set(wish.itemId, { wish, slot });
          else if (wish.received) known.wish = { ...known.wish, received: true };
        }

        return (
          <div
            key={character.id}
            className={classes.member}
            data-testid="member-row"
            style={{ '--member-color': classColor } as CSSProperties}
          >
            <div className={classes.memberIdentity}>
              <Avatar
                src={
                  getThumbnailUrl({
                    thumbnail: character.thumbnail ?? undefined,
                    region: character.region ?? undefined,
                  }) ?? undefined
                }
                size={40}
                radius="md"
                alt=""
              />
              <Stack gap={0} style={{ minWidth: 0 }}>
                <Group gap={6} wrap="nowrap">
                  <Text fw={700} size="sm" truncate style={{ color: classColor }}>
                    {character.name}
                  </Text>
                  {ownCharacterIds.includes(character.id) && (
                    <Badge size="xs" variant="default" style={{ textTransform: 'none' }}>
                      {t('roster.you')}
                    </Badge>
                  )}
                </Group>
                {subtitle && (
                  <Text size="xs" c="dimmed" truncate>
                    {subtitle}
                  </Text>
                )}
              </Stack>
            </div>

            <div className={classes.memberItems}>
              {!hasWishlist && (
                <Text size="xs" c="dimmed">
                  {t('loot.no_wishlist')}
                </Text>
              )}

              {selectedItemIds != null &&
                [...selectedWishes.values()].map(({ wish, slot }) => {
                  const itemName = wish.itemName ?? `#${wish.itemId}`;
                  return (
                    <div
                      key={wish.itemId}
                      className={classes.chip}
                      data-received={wish.received || undefined}
                      aria-label={itemName}
                      // Pièce de set : la sélection porte sur son jeton (SIMS-167).
                      {...pressable(() => onSelectItem(lootKeyOf(wish)))}
                    >
                      <WowheadLink itemId={wish.itemId} itemLevel={itemLevel}>
                        <span className={classes.chipIcon} style={iconBackground(wish.icon)} />
                      </WowheadLink>
                      <Stack gap={0} style={{ minWidth: 0 }}>
                        <Text
                          className={classes.chipName}
                          truncate
                          style={{ color: getQualityColor(wish.quality ?? 0) }}
                        >
                          {itemName}
                        </Text>
                        <Group gap={4} wrap="nowrap">
                          {wish.received && (
                            <IconCheck size={12} color="var(--mantine-color-teal-5)" />
                          )}
                          <Text size="xs" c={wish.received ? 'teal' : 'dimmed'} truncate>
                            {wish.received
                              ? t('roster.received')
                              : slotLabel(slot, character.class)}
                          </Text>
                        </Group>
                      </Stack>
                    </div>
                  );
                })}

              {selectedItemIds == null &&
                hasWishlist &&
                getSlotGroups(character.class, itemsBySlot, extraWeaponSlots).map(
                  ({ group, slots }, index) => (
                    <Group key={group} gap={4} wrap="nowrap">
                      {index > 0 && <span className={wishlistClasses.rosterGap} aria-hidden />}
                      {slots.map((slot) => {
                        const entry = itemsBySlot[slot];
                        const label = slotLabel(slot, character.class);
                        if (!entry) {
                          return (
                            <Tooltip
                              key={slot}
                              label={t('roster.slot_empty', { slot: label })}
                              withArrow
                            >
                              <span
                                className={`${wishlistClasses.rosterIcon} ${classes.memberIcon}`}
                                data-empty
                                style={iconBackground(SLOT_DETAILS[slot]?.icon)}
                              />
                            </Tooltip>
                          );
                        }
                        const wanted = demand.get(lootKeyOf(entry))?.wishers.length ?? 1;
                        const itemName = entry.itemName ?? `#${entry.itemId}`;
                        const hint = [
                          t('roster.slot_item', { slot: label, item: itemName }),
                          t('roster.wanted_by', { count: wanted }),
                          entry.received ? t('roster.received') : null,
                        ]
                          .filter(Boolean)
                          .join(' · ');
                        return (
                          <Tooltip key={slot} label={hint} withArrow>
                            <span
                              className={wishlistClasses.rosterIconButton}
                              aria-label={itemName}
                              data-received={entry.received || undefined}
                              {...pressable(() => onSelectItem(lootKeyOf(entry)))}
                            >
                              <WowheadLink
                                itemId={entry.itemId}
                                itemLevel={itemLevel}
                                style={{ display: 'block' }}
                              >
                                <span
                                  className={`${wishlistClasses.rosterIcon} ${classes.memberIcon}`}
                                  style={iconBackground(entry.icon)}
                                />
                              </WowheadLink>
                              {wanted > 1 && (
                                <span className={wishlistClasses.rosterIconCount} aria-hidden>
                                  {wanted}
                                </span>
                              )}
                            </span>
                          </Tooltip>
                        );
                      })}
                    </Group>
                  ),
                )}
            </div>

            <div className={classes.memberActions}>
              {selectedItemIds != null && selectedWishes.size > 1 && seeking > 0 && (
                <Badge variant="light" color="brand" style={{ textTransform: 'none' }}>
                  {t('loot.member_seeking', { count: seeking })}
                </Badge>
              )}
              {selectedItemIds != null && selectedWishes.size > 1 && received > 0 && (
                <Badge
                  variant="light"
                  color="teal"
                  leftSection={<IconCheck size={12} />}
                  style={{ textTransform: 'none' }}
                >
                  {t('loot.member_received', { count: received })}
                </Badge>
              )}
              <Tooltip label={t('roster.view')} withArrow>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="lg"
                  aria-label={`${t('roster.view')} — ${character.name}`}
                  onClick={() => onViewWishlist(character.id)}
                >
                  <IconEye size={18} />
                </ActionIcon>
              </Tooltip>
            </div>
          </div>
        );
      })}
    </div>
  );
}
