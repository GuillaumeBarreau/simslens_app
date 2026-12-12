import { Group, Text } from '@mantine/core';
import { classColors } from 'components/design-system/tokens';
import { normalizeClass } from 'utils';

import type { RaidPlayer } from '../raidGroups';

interface PlayerNameProps {
  player: RaidPlayer | undefined;
  /** Affiché quand le compte n'a plus de personnage dans la guilde. */
  fallback: string;
  size?: 'xs' | 'sm';
}

export default function PlayerName({ player, fallback, size = 'sm' }: PlayerNameProps) {
  const classKey = player?.class ? String(player.class).toLowerCase().replace(/\s+/g, '_') : null;
  const color =
    (classKey && classColors[classKey as keyof typeof classColors]) ||
    'var(--mantine-color-gray-5)';

  return (
    <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
      {player?.class && (
        <img
          src={`/src/character/class/${normalizeClass(player.class)}-icon.svg`}
          alt=""
          style={{ width: 16, height: 16, flexShrink: 0 }}
        />
      )}
      <Text size={size} fw={600} lineClamp={1} style={{ color }}>
        {player?.name ?? fallback}
      </Text>
    </Group>
  );
}
