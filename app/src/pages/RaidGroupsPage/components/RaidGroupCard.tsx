import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCalendarPlus,
  IconClock,
  IconDots,
  IconPencil,
  IconPlugConnectedX,
  IconTrash,
  IconUserOff,
  IconUserPlus,
  IconX,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import {
  useRemoveRaidGroupMember,
  useUnlinkRaidGroupSession,
  useUpdateRaidGroupMemberRole,
} from 'hooks/queries';
import { useTranslation } from 'react-i18next';
import type {
  RaidGroup,
  RaidGroupMember,
  RaidGroupRole,
  RaidGroupSession,
} from 'types/raidGroup.types';

import {
  type AvailabilitySlot,
  type RaidPlayer,
  sessionConflictsByUser,
  uncoveredSessions,
} from '../raidGroups';
import { notifyRaidGroupError } from './notifyError';
import PlayerName from './PlayerName';

const ROLES: RaidGroupRole[] = ['TANK', 'HEALER', 'DPS'];

export function sessionLabel(session: RaidGroupSession): string {
  return `${dayjs(session.date).format('ddd D MMM')} · ${session.startTime} – ${session.endTime}`;
}

interface RaidGroupCardProps {
  group: RaidGroup;
  /** Tous les groupes de la semaine, tous raids confondus : pour repérer les soirées qui se chevauchent. */
  weekGroups?: RaidGroup[];
  players: Map<string, RaidPlayer>;
  slotsByUser: Map<string, AvailabilitySlot[]>;
  /** Officier, sur une semaine encore modifiable. */
  canManage: boolean;
  /**
   * Les disponibilités de toute la guilde sont chargées (officiers) : sinon
   * seul le joueur connecté peut être signalé indisponible.
   */
  knowsAllAvailabilities: boolean;
  currentUserId: string | null;
  onAddPlayers: (group: RaidGroup) => void;
  onAddSession: (group: RaidGroup) => void;
  onRename: (group: RaidGroup) => void;
  onDelete: (group: RaidGroup) => void;
}

export default function RaidGroupCard({
  group,
  weekGroups,
  players,
  slotsByUser,
  canManage,
  knowsAllAvailabilities,
  currentUserId,
  onAddPlayers,
  onAddSession,
  onRename,
  onDelete,
}: RaidGroupCardProps) {
  const { t } = useTranslation('raidGroups');
  const removeMember = useRemoveRaidGroupMember();
  const updateRole = useUpdateRaidGroupMemberRole();
  const unlinkSession = useUnlinkRaidGroupSession();

  const ref = { groupId: group.id, realmId: group.realmId };
  const isMine = !!currentUserId && group.members.some((m) => m.userId === currentUserId);
  const { maxPlayers } = group.raid;

  const missedBy = (member: RaidGroupMember): RaidGroupSession[] => {
    if (!knowsAllAvailabilities && member.userId !== currentUserId) return [];
    return uncoveredSessions(slotsByUser.get(member.userId), group.sessions);
  };
  const conflictsByUser = sessionConflictsByUser(group, weekGroups ?? []);
  /** Soirées où le membre s'est déclaré absent au calendrier. */
  const absencesOf = (member: RaidGroupMember): RaidGroupSession[] =>
    group.sessions.filter((session) => session.absentUserIds.includes(member.userId));

  return (
    <Card withBorder radius="md" padding="md" data-testid={`raid-group-${group.id}`}>
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <div style={{ minWidth: 0 }}>
            <Group gap="xs">
              <Text fw={700} size="lg" lineClamp={1}>
                {group.name}
              </Text>
              {isMine && (
                <Badge color="green" variant="light" size="sm">
                  {t('groups.yours')}
                </Badge>
              )}
            </Group>
            <Text size="xs" c="dimmed">
              {maxPlayers
                ? t('groups.playersOfMax', { count: group.members.length, max: maxPlayers })
                : t('groups.players', { count: group.members.length })}
            </Text>
            {group.note && (
              <Text size="xs" c="dimmed" mt={2}>
                {group.note}
              </Text>
            )}
          </div>
          {canManage && (
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <ActionIcon variant="subtle" color="gray" aria-label={group.name}>
                  <IconDots size={18} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconPencil size={14} />} onClick={() => onRename(group)}>
                  {t('groups.rename')}
                </Menu.Item>
                <Menu.Item
                  color="red"
                  leftSection={<IconTrash size={14} />}
                  onClick={() => onDelete(group)}
                >
                  {t('groups.delete')}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </Group>

        <Divider label={t('sessions.title')} labelPosition="left" />
        {group.sessions.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t('sessions.none')}
          </Text>
        ) : (
          <Stack gap={4}>
            {group.sessions.map((session) => (
              <Group key={session.id} justify="space-between" wrap="nowrap">
                <Group gap={6} wrap="nowrap">
                  <IconClock size={14} color="var(--mantine-color-dimmed)" />
                  <Text size="sm">{sessionLabel(session)}</Text>
                </Group>
                {canManage && (
                  <Group gap={2} wrap="nowrap">
                    <Tooltip label={t('sessions.unlink')}>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="gray"
                        aria-label={t('sessions.unlink')}
                        loading={
                          unlinkSession.isPending && unlinkSession.variables?.eventId === session.id
                        }
                        disabled={unlinkSession.isPending}
                        onClick={() =>
                          unlinkSession.mutate(
                            { eventId: session.id, realmId: group.realmId },
                            { onError: (error) => notifyRaidGroupError(t, error) },
                          )
                        }
                      >
                        <IconPlugConnectedX size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                )}
              </Group>
            ))}
          </Stack>
        )}

        {group.members.length === 0 ? (
          <>
            <Divider />
            <Text size="sm" c="dimmed">
              {t('groups.noMembers')}
            </Text>
          </>
        ) : (
          ROLES.map((role) => {
            const members = group.members.filter((member) => member.role === role);
            if (members.length === 0) return null;
            return (
              <Stack key={role} gap={4}>
                <Divider label={`${t(`roles.${role}`)} (${members.length})`} labelPosition="left" />
                {members.map((member) => {
                  const missed = missedBy(member);
                  const absences = absencesOf(member);
                  const conflicts = conflictsByUser.get(member.userId) ?? [];
                  return (
                    <Group key={member.id} justify="space-between" wrap="nowrap" gap="xs">
                      <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                        <PlayerName
                          player={players.get(member.userId)}
                          fallback={t('members.unknown')}
                        />
                        {absences.length > 0 && (
                          <Tooltip label={absences.map(sessionLabel).join(' ; ')}>
                            <Badge
                              color="red"
                              variant="light"
                              size="sm"
                              leftSection={<IconUserOff size={12} />}
                              style={{ flexShrink: 0 }}
                            >
                              {t('members.absent', { count: absences.length })}
                            </Badge>
                          </Tooltip>
                        )}
                        {conflicts.length > 0 && (
                          <Tooltip
                            multiline
                            maw={320}
                            label={conflicts
                              .map(({ session, otherGroup, otherSession }) =>
                                t('members.conflictTooltip', {
                                  session: sessionLabel(session),
                                  group: `${otherGroup.raid.name} — ${otherGroup.name}`,
                                  other: sessionLabel(otherSession),
                                }),
                              )
                              .join(' ; ')}
                          >
                            <Badge
                              color="orange"
                              variant="light"
                              size="sm"
                              leftSection={<IconAlertTriangle size={12} />}
                              style={{ flexShrink: 0 }}
                            >
                              {t('members.conflict', { count: conflicts.length })}
                            </Badge>
                          </Tooltip>
                        )}
                        {missed.length > 0 && (
                          <Tooltip
                            multiline
                            maw={280}
                            label={t('members.unavailableTooltip', {
                              sessions: missed.map(sessionLabel).join(' ; '),
                            })}
                          >
                            <Badge
                              color="orange"
                              variant="light"
                              size="sm"
                              leftSection={<IconAlertTriangle size={12} />}
                              style={{ flexShrink: 0 }}
                            >
                              {t('members.unavailable', { count: missed.length })}
                            </Badge>
                          </Tooltip>
                        )}
                      </Group>
                      {canManage && (
                        <Menu position="bottom-end" withinPortal>
                          <Menu.Target>
                            <ActionIcon
                              size="sm"
                              variant="subtle"
                              color="gray"
                              aria-label={players.get(member.userId)?.name ?? member.userId}
                            >
                              <IconDots size={14} />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            {ROLES.filter((other) => other !== role).map((other) => (
                              <Menu.Item
                                key={other}
                                onClick={() =>
                                  updateRole.mutate(
                                    { ...ref, userId: member.userId, role: other },
                                    { onError: (error) => notifyRaidGroupError(t, error) },
                                  )
                                }
                              >
                                {t('members.setRole', { role: t(`roles.${other}_one`) })}
                              </Menu.Item>
                            ))}
                            <Menu.Item
                              color="red"
                              leftSection={<IconX size={14} />}
                              onClick={() =>
                                removeMember.mutate(
                                  { ...ref, userId: member.userId },
                                  { onError: (error) => notifyRaidGroupError(t, error) },
                                )
                              }
                            >
                              {t('members.remove')}
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      )}
                    </Group>
                  );
                })}
              </Stack>
            );
          })
        )}

        {canManage && (
          <Group gap="xs" mt="xs">
            <Button
              size="xs"
              variant="light"
              leftSection={<IconUserPlus size={14} />}
              onClick={() => onAddPlayers(group)}
            >
              {t('groups.addPlayers')}
            </Button>
            <Button
              size="xs"
              variant="subtle"
              leftSection={<IconCalendarPlus size={14} />}
              onClick={() => onAddSession(group)}
            >
              {t('sessions.add')}
            </Button>
          </Group>
        )}
      </Stack>
    </Card>
  );
}
