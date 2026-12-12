import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  ScrollArea,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowsExchange, IconSearch } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useAddRaidGroupMember } from 'hooks/queries';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RaidGroup, RaidGroupRole } from 'types/raidGroup.types';

import {
  type AvailabilitySlot,
  buildCandidates,
  type Candidate,
  type RaidPlayer,
  suggestRole,
} from '../raidGroups';
import { notifyRaidGroupError } from './notifyError';
import PlayerName from './PlayerName';

const ROLES: RaidGroupRole[] = ['TANK', 'HEALER', 'DPS'];

interface PlayerPickerModalProps {
  /** Groupe à compléter ; `null` ferme la fenêtre. */
  group: RaidGroup | null;
  /** Tous les groupes de la semaine, pour savoir qui est déjà affecté. */
  groups: RaidGroup[];
  players: RaidPlayer[];
  slotsByUser: Map<string, AvailabilitySlot[]>;
  onClose: () => void;
}

export default function PlayerPickerModal({
  group,
  groups,
  players,
  slotsByUser,
  onClose,
}: PlayerPickerModalProps) {
  const { t } = useTranslation('raidGroups');
  const addMember = useAddRaidGroupMember();
  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [roles, setRoles] = useState<Record<string, RaidGroupRole>>({});
  const [moving, setMoving] = useState<Candidate | null>(null);

  const candidates = useMemo(
    () => (group ? buildCandidates(group, groups, players, slotsByUser) : []),
    [group, groups, players, slotsByUser],
  );

  if (!group) return null;

  const needle = search.trim().toLowerCase();
  const visible = candidates.filter(
    (candidate) =>
      (!onlyAvailable || candidate.available) &&
      (!needle ||
        candidate.player.characterNames.some((name) => name.toLowerCase().includes(needle))),
  );
  const isFull = !!group.raid.maxPlayers && group.members.length >= group.raid.maxPlayers;
  const roleOf = (candidate: Candidate) => roles[candidate.player.userId] ?? suggestRole(candidate);

  const assign = (candidate: Candidate, move: boolean) => {
    addMember.mutate(
      {
        groupId: group.id,
        realmId: group.realmId,
        payload: { userId: candidate.player.userId, role: roleOf(candidate), move },
      },
      {
        onSuccess: () => {
          setMoving(null);
          notifications.show({
            message: t(move ? 'notifications.memberMoved' : 'notifications.memberAdded', {
              player: candidate.player.name,
              group: group.name,
            }),
            color: 'green',
          });
        },
        onError: (error) => {
          setMoving(null);
          notifyRaidGroupError(t, error);
        },
      },
    );
  };

  return (
    <>
      <Modal opened onClose={onClose} title={t('picker.title', { name: group.name })} size="xl">
        <Stack gap="sm">
          <Group align="flex-end">
            <TextInput
              style={{ flex: 1 }}
              placeholder={t('picker.search')}
              aria-label={t('picker.search')}
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            <Switch
              label={t('picker.onlyAvailable')}
              checked={onlyAvailable}
              onChange={(event) => setOnlyAvailable(event.currentTarget.checked)}
            />
          </Group>

          {isFull && <Alert color="orange">{t('picker.full')}</Alert>}

          <ScrollArea.Autosize mah={460}>
            <Stack gap={6}>
              {visible.length === 0 && (
                <Text size="sm" c="dimmed" ta="center" py="md">
                  {t(players.length === 0 ? 'picker.noPlayers' : 'picker.empty')}
                </Text>
              )}
              {visible.map((candidate) => (
                <Group
                  key={candidate.player.userId}
                  justify="space-between"
                  wrap="nowrap"
                  gap="sm"
                  px="xs"
                  py={6}
                  data-testid={`candidate-${candidate.player.userId}`}
                  style={{ borderRadius: 6, backgroundColor: 'var(--mantine-color-dark-6)' }}
                >
                  <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                    <Group gap="xs" wrap="nowrap">
                      <PlayerName player={candidate.player} fallback="" />
                      {candidate.slots.length > 0 && (
                        <Badge
                          size="xs"
                          variant="light"
                          color={candidate.available ? 'green' : 'orange'}
                          style={{ flexShrink: 0 }}
                        >
                          {candidate.available
                            ? t('picker.available')
                            : t('picker.missing', { count: candidate.missedSessions.length })}
                        </Badge>
                      )}
                    </Group>
                    <Text size="xs" c="dimmed" lineClamp={2}>
                      {candidate.slots.length === 0
                        ? t('picker.noAvailability')
                        : candidate.slots
                            .map(
                              (slot) =>
                                `${dayjs(slot.date).format('ddd')} ${slot.startTime}–${slot.endTime}`,
                            )
                            .join(' · ')}
                    </Text>
                  </Stack>

                  {candidate.status === 'in_group' ? (
                    <Badge color="green" variant="light" style={{ flexShrink: 0 }}>
                      {t('picker.inGroup')}
                    </Badge>
                  ) : (
                    <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
                      {candidate.status === 'elsewhere' && (
                        <Badge color="orange" variant="light">
                          {t('picker.elsewhere', { group: candidate.assignedTo?.name })}
                        </Badge>
                      )}
                      <Select
                        size="xs"
                        w={110}
                        aria-label={candidate.player.name}
                        allowDeselect={false}
                        data={ROLES.map((role) => ({ value: role, label: t(`roles.${role}_one`) }))}
                        value={roleOf(candidate)}
                        onChange={(role) =>
                          role &&
                          setRoles((current) => ({
                            ...current,
                            [candidate.player.userId]: role as RaidGroupRole,
                          }))
                        }
                      />
                      {candidate.status === 'elsewhere' ? (
                        <Button
                          size="xs"
                          variant="light"
                          color="orange"
                          disabled={isFull}
                          leftSection={<IconArrowsExchange size={14} />}
                          onClick={() => setMoving(candidate)}
                        >
                          {t('picker.move')}
                        </Button>
                      ) : (
                        <Button
                          size="xs"
                          disabled={isFull}
                          loading={
                            addMember.isPending &&
                            addMember.variables?.payload.userId === candidate.player.userId
                          }
                          onClick={() => assign(candidate, false)}
                        >
                          {t('picker.add')}
                        </Button>
                      )}
                    </Group>
                  )}
                </Group>
              ))}
            </Stack>
          </ScrollArea.Autosize>
        </Stack>
      </Modal>

      <Modal
        opened={!!moving}
        onClose={() => setMoving(null)}
        title={t('picker.moveTitle', { player: moving?.player.name })}
        centered
        zIndex={400}
      >
        <Stack gap="md">
          <Text size="sm">
            {t('picker.moveText', {
              player: moving?.player.name,
              from: moving?.assignedTo?.name,
              to: group.name,
            })}
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setMoving(null)}>
              {t('picker.cancel')}
            </Button>
            <Button
              color="orange"
              loading={addMember.isPending}
              onClick={() => moving && assign(moving, true)}
            >
              {t('picker.moveConfirm')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
