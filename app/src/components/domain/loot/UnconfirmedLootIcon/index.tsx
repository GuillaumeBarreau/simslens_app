import { Box, Tooltip } from '@mantine/core';
import { IconHourglassHigh } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

interface UnconfirmedLootIconProps {
  /** L'objet n'est attribué à son boss que par une seule source. */
  unconfirmed?: boolean | null;
  size?: number;
}

/**
 * Marque « en attente de confirmation » d'un butin de raid qu'une seule source
 * attribue à son boss (`boss_drop.confirmed` à false, WoW Forever). Rien pour
 * un butin confirmé.
 */
export function UnconfirmedLootIcon({ unconfirmed, size = 16 }: UnconfirmedLootIconProps) {
  const { t } = useTranslation('common');
  if (!unconfirmed) return null;
  const label = t('loot_catalog.unconfirmed');
  return (
    <Tooltip label={label} withArrow multiline maw={260} zIndex={1300}>
      <Box
        component="span"
        role="img"
        aria-label={label}
        style={{ display: 'flex', flexShrink: 0, color: 'var(--mantine-color-yellow-5)' }}
      >
        <IconHourglassHigh size={size} stroke={1.75} />
      </Box>
    </Tooltip>
  );
}
