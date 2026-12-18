import { Button, Group, Select } from '@mantine/core';
import { Text } from 'components/design-system/atoms';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GuildRoster } from 'types/guildRoster.types';

import { rosterIdOfValue, rosterOptions } from '../guildRosters';
import classes from '../RosterPage.module.css';

interface RosterAssignBarProps {
  selectedIds: number[];
  rosters: GuildRoster[];
  isAssigning: boolean;
  onAssign: (characterIds: number[], rosterId: number | null) => void;
  onClear: () => void;
}

/** Assignation en lot des personnages cochés à un roster (SIMS-159). */
export function RosterAssignBar({
  selectedIds,
  rosters,
  isAssigning,
  onAssign,
  onClear,
}: RosterAssignBarProps) {
  const { t } = useTranslation('roster');
  const [target, setTarget] = useState<string | null>(null);

  return (
    <Group className={classes.assignBar} justify="space-between" gap="sm" px="md" py="xs">
      <Text size="sm" fw={600}>
        {t('guild_rosters.selected', { count: selectedIds.length })}
      </Text>
      <Group gap="xs">
        <Select
          size="xs"
          w={180}
          aria-label={t('guild_rosters.assign_to')}
          placeholder={t('guild_rosters.assign_to')}
          data={rosterOptions(rosters, t('guild_rosters.none'))}
          value={target}
          onChange={setTarget}
        />
        <Button
          size="xs"
          disabled={target === null}
          loading={isAssigning}
          onClick={() => {
            if (target === null) return;
            onAssign(selectedIds, rosterIdOfValue(target));
            setTarget(null);
          }}
        >
          {t('guild_rosters.assign')}
        </Button>
        <Button size="xs" variant="subtle" color="gray" onClick={onClear}>
          {t('guild_rosters.clear_selection')}
        </Button>
      </Group>
    </Group>
  );
}
