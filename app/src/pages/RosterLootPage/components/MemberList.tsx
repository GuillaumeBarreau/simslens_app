import { ActionIcon, Avatar, Badge, Group, Progress, Stack, Text, Tooltip } from '@mantine/core';
import { IconCheck, IconEye } from '@tabler/icons-react';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import { useSpecializationLabel } from 'hooks/useSpecializationLabel';
import { SLOT_DETAILS } from 'pages/WishlistPage/constants';
import type { ItemDemand, MemberMatch } from 'pages/WishlistPage/rosterLoot';
import wishlistClasses from 'pages/WishlistPage/WishlistPage.module.css';
import {
  getSlotGroups,
  getSlotLabelKey,
  getWishlistProgress,
} from 'pages/WishlistPage/wishlistPlan';
import { useTranslation } from 'react-i18next';
import { getThumbnailUrl, normalizeClass } from 'utils';
import { resolveBlizzardIcon } from 'utils/resolveIconPath';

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
 * Volet « roster » (SIMS-128) : une ligne par personnage — identité, complétion
 * de la wishlist, objets souhaités en icônes. Avec une sélection, les objets
 * choisis ressortent et les autres s'effacent ; cliquer une icône choisit l'objet.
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
      {matches.map(({ member, seeking, received }) => {
        const { character, itemsBySlot } = member;
        const hasWishlist = Object.keys(itemsBySlot).length > 0;
        const progress = getWishlistProgress(character.class, itemsBySlot, extraWeaponSlots);
        const groups = getSlotGroups(character.class, itemsBySlot, extraWeaponSlots);
        return (
          <div key={character.id} className={wishlistClasses.rosterRow} data-testid="member-row">
            <div className={wishlistClasses.rosterIdentity}>
              <Avatar
                src={
                  getThumbnailUrl({
                    thumbnail: character.thumbnail ?? undefined,
                    region: character.region ?? undefined,
                  }) ?? undefined
                }
                size={36}
                radius="sm"
                alt=""
              />
              <Stack gap={0} style={{ minWidth: 0 }}>
                <Group gap={6} wrap="nowrap">
                  <Text
                    fw={600}
                    size="sm"
                    truncate
                    style={{ color: CLASS_COLORS[normalizeClass(character.class)] }}
                  >
                    {character.name}
                  </Text>
                  {ownCharacterIds.includes(character.id) && (
                    <Badge size="xs" variant="default" style={{ textTransform: 'none' }}>
                      {t('roster.you')}
                    </Badge>
                  )}
                </Group>
                {character.spec && (
                  <Text size="xs" c="dimmed" truncate>
                    {specializationLabel(character.spec)}
                  </Text>
                )}
              </Stack>
            </div>

            <Stack gap={4} className={wishlistClasses.rosterCompletion}>
              <Text size="xs" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {t('page.progress_value', { filled: progress.filled, total: progress.total })}
              </Text>
              <Progress
                value={progress.percent}
                size="xs"
                radius="xl"
                color={progress.filled >= progress.total ? 'teal' : 'brand'}
              />
            </Stack>

            <div className={wishlistClasses.rosterIcons}>
              {!hasWishlist && (
                <Text size="xs" c="dimmed">
                  {t('loot.no_wishlist')}
                </Text>
              )}
              {hasWishlist &&
                groups.map(({ group, slots }, index) => (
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
                              className={wishlistClasses.rosterIcon}
                              data-empty
                              style={{
                                backgroundImage: `url(${resolveBlizzardIcon(SLOT_DETAILS[slot]?.icon)})`,
                              }}
                            />
                          </Tooltip>
                        );
                      }
                      const wanted = demand.get(entry.itemId)?.wishers.length ?? 1;
                      const selected = selectedItemIds?.has(entry.itemId) ?? false;
                      const itemName = entry.itemName ?? `#${entry.itemId}`;
                      const hint = [
                        t('roster.slot_item', { slot: label, item: itemName }),
                        t('roster.wanted_by', { count: wanted }),
                        entry.received ? t('roster.received') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      const select = () => onSelectItem(entry.itemId);
                      return (
                        <Tooltip key={slot} label={hint} withArrow>
                          <span
                            role="button"
                            tabIndex={0}
                            className={wishlistClasses.rosterIconButton}
                            aria-label={itemName}
                            aria-pressed={selected}
                            data-highlight={selected || undefined}
                            data-faded={(selectedItemIds != null && !selected) || undefined}
                            data-received={entry.received || undefined}
                            onClick={(event) => {
                              event.preventDefault();
                              select();
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                select();
                              }
                            }}
                          >
                            <WowheadLink
                              itemId={entry.itemId}
                              itemLevel={itemLevel}
                              style={{ display: 'block' }}
                            >
                              <span
                                className={wishlistClasses.rosterIcon}
                                style={{
                                  backgroundImage: `url(${resolveBlizzardIcon(entry.icon)})`,
                                }}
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
                ))}
            </div>

            <Group gap={6} wrap="nowrap" className={classes.memberStatus}>
              {selectedItemIds != null && seeking > 0 && (
                <Badge variant="light" color="brand" style={{ textTransform: 'none' }}>
                  {t('loot.member_seeking', { count: seeking })}
                </Badge>
              )}
              {selectedItemIds != null && received > 0 && (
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
            </Group>
          </div>
        );
      })}
    </div>
  );
}
