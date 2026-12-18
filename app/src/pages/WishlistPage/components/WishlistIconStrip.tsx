import { Group, Tooltip } from '@mantine/core';
import { WowheadLink } from 'components/domain/loot/WowheadLink';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveBlizzardIcon } from 'utils/resolveIconPath';

import { SLOT_DETAILS } from '../constants';
import { type ItemDemand, lootKeyOf, type RosterWish } from '../rosterLoot';
import classes from '../WishlistPage.module.css';
import { getSlotGroups, getSlotLabelKey } from '../wishlistPlan';

interface WishlistIconStripProps {
  characterClass: string;
  itemsBySlot: Record<string, RosterWish>;
  /** Demande par objet dans le roster : nombre de personnages qui le veulent. */
  demand: Map<number, ItemDemand>;
  /**
   * Clé de butin mise en avant (objet, ou jeton de pièces de set) : les autres
   * icônes s'estompent. Un clic renvoie la clé de l'icône (SIMS-167).
   */
  highlightedId: number | null;
  onToggle: (lootKey: number) => void;
  itemLevel?: number;
  /** Côté des icônes en pixels (28 par défaut). */
  iconSize?: number;
  /** Toutes les icônes sur une ligne, sans retour (suivi, SIMS-163). */
  singleLine?: boolean;
}

/**
 * Objets de la wishlist d'un personnage, en icônes groupées par emplacement
 * (vue roster de la wishlist, SIMS-250 ; suivi, SIMS-161). Bordure verte : objet
 * déjà reçu ; pastille : nombre de personnages qui le veulent. Un clic met
 * l'objet en avant, l'infobulle Wowhead reste au survol.
 */
export function WishlistIconStrip({
  characterClass,
  itemsBySlot,
  demand,
  highlightedId,
  onToggle,
  itemLevel,
  iconSize,
  singleLine = false,
}: WishlistIconStripProps) {
  const { t } = useTranslation('wishlist');
  const slotLabel = (slot: string) =>
    t(getSlotLabelKey(slot, characterClass), { defaultValue: SLOT_DETAILS[slot]?.label ?? slot });

  return (
    <div
      className={classes.rosterIcons}
      data-single-line={singleLine || undefined}
      style={iconSize ? ({ '--roster-icon-size': `${iconSize}px` } as CSSProperties) : undefined}
    >
      {getSlotGroups(characterClass, itemsBySlot).map(({ group, slots }, index) => (
        <Group key={group} gap={4} wrap="nowrap">
          {index > 0 && <span className={classes.rosterGap} aria-hidden />}
          {slots.map((slot) => {
            const entry = itemsBySlot[slot];
            const label = slotLabel(slot);
            if (!entry) {
              return (
                <Tooltip key={slot} label={t('roster.slot_empty', { slot: label })} withArrow>
                  <span
                    className={classes.rosterIcon}
                    data-empty
                    style={{
                      backgroundImage: `url(${resolveBlizzardIcon(SLOT_DETAILS[slot]?.icon)})`,
                    }}
                  />
                </Tooltip>
              );
            }
            const key = lootKeyOf(entry);
            const isHighlighted = key === highlightedId;
            const wanted = demand.get(key)?.wishers.length ?? 1;
            const hint = [
              t('roster.slot_item', { slot: label, item: entry.itemName ?? `#${entry.itemId}` }),
              entry.tokenName ? t('roster.via_token', { token: entry.tokenName }) : null,
              t(entry.tokenName ? 'roster.wanted_by_token' : 'roster.wanted_by', { count: wanted }),
              entry.received ? t('roster.received') : null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Tooltip key={slot} label={hint} withArrow>
                <span
                  role="button"
                  tabIndex={0}
                  className={classes.rosterIconButton}
                  aria-pressed={isHighlighted}
                  data-highlight={isHighlighted || undefined}
                  data-faded={(highlightedId != null && !isHighlighted) || undefined}
                  data-received={entry.received || undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggle(key);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.stopPropagation();
                      onToggle(key);
                    }
                  }}
                >
                  <WowheadLink
                    itemId={entry.itemId}
                    itemLevel={itemLevel}
                    style={{ display: 'block' }}
                  >
                    <span
                      className={classes.rosterIcon}
                      role="img"
                      aria-label={entry.itemName}
                      style={{ backgroundImage: `url(${resolveBlizzardIcon(entry.icon)})` }}
                    />
                  </WowheadLink>
                  {wanted > 1 && (
                    <span className={classes.rosterIconCount} aria-hidden>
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
  );
}
