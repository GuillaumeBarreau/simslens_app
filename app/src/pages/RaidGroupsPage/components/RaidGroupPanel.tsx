import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Menu,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconArrowsExchange,
  IconCalendarPlus,
  IconDots,
  IconPencil,
  IconPlugConnectedX,
  IconPlus,
  IconTrash,
  IconUserPlus,
  IconX,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import {
  useAddRaidGroupMember,
  useRemoveRaidGroupMember,
  useUnlinkRaidGroupSession,
  useUpdateRaidGroupMemberRole,
} from 'hooks/queries';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RaidGroup, RaidGroupRole, RaidGroupSession } from 'types/raidGroup.types';

import {
  type AvailabilitySlot,
  availableCountOn,
  buildNightRoster,
  defaultSession,
  type MemberNightState,
  type NightCandidate,
  type NightMember,
  type RaidPlayer,
  weekDays,
} from '../raidGroups';
import { notifyRaidGroupError } from './notifyError';
import PlayerName from './PlayerName';

const ROLES: RaidGroupRole[] = ['TANK', 'HEALER', 'DPS'];

const STATE_COLORS: Record<MemberNightState, string> = {
  present: 'green',
  late: 'yellow',
  absent: 'red',
  conflict: 'orange',
  unanswered: 'gray',
};

export function sessionLabel(session: RaidGroupSession): string {
  return `${dayjs(session.date).format('ddd D MMM')} · ${session.startTime} – ${session.endTime}`;
}

interface RaidGroupPanelProps {
  group: RaidGroup;
  /** Tous les groupes de la semaine, tous raids confondus : conflits et affectations. */
  weekGroups: RaidGroup[];
  players: RaidPlayer[];
  slotsByUser: Map<string, AvailabilitySlot[]>;
  /** Officier, sur une semaine encore modifiable. */
  canManage: boolean;
  /**
   * Les disponibilités de toute la guilde sont chargées (officiers) : sinon
   * seuls les créneaux du joueur connecté sont connus.
   */
  knowsAllAvailabilities: boolean;
  currentUserId: string | null;
  onAddPlayers: (group: RaidGroup) => void;
  /** `day` : jour choisi dans le bandeau de la semaine, "YYYY-MM-DD". */
  onAddSession: (group: RaidGroup, day?: string) => void;
  onRename: (group: RaidGroup) => void;
  onDelete: (group: RaidGroup) => void;
}

/**
 * Un groupe de raid, organisé par jour (SIMS-105) : le bandeau de sa semaine,
 * puis, pour la soirée choisie, qui est là dans le groupe et quels joueurs hors
 * groupe sont disponibles ce soir-là.
 */
export default function RaidGroupPanel({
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
}: RaidGroupPanelProps) {
  const { t } = useTranslation('raidGroups');
  const addMember = useAddRaidGroupMember();
  const removeMember = useRemoveRaidGroupMember();
  const updateRole = useUpdateRaidGroupMemberRole();
  const unlinkSession = useUnlinkRaidGroupSession();

  const [chosenSessionId, setChosenSessionId] = useState<number | null>(null);
  const [roles, setRoles] = useState<Record<string, RaidGroupRole>>({});
  const [moving, setMoving] = useState<NightCandidate | null>(null);

  const ref = { groupId: group.id, realmId: group.realmId };
  const isMine = !!currentUserId && group.members.some((m) => m.userId === currentUserId);
  const { maxPlayers } = group.raid;
  const isFull = !!maxPlayers && group.members.length >= maxPlayers;
  const playersById = useMemo(
    () => new Map(players.map((player) => [player.userId, player])),
    [players],
  );

  const rosters = useMemo(
    () =>
      new Map(
        group.sessions.map((session) => [
          session.id,
          buildNightRoster(group, session, weekGroups, players, slotsByUser),
        ]),
      ),
    [group, weekGroups, players, slotsByUser],
  );

  const session =
    group.sessions.find((candidate) => candidate.id === chosenSessionId) ??
    defaultSession(group.sessions);
  const roster = session ? rosters.get(session.id) : undefined;
  const nightMembers = new Map<string, NightMember>(
    (roster?.members ?? []).map((entry) => [entry.member.userId, entry]),
  );
  const today = dayjs().format('YYYY-MM-DD');

  const roleOf = (candidate: NightCandidate) => roles[candidate.userId] ?? candidate.role;
  const nameOf = (candidate: NightCandidate) => candidate.player?.name ?? t('members.unknown');

  const assign = (candidate: NightCandidate, move: boolean) => {
    addMember.mutate(
      { ...ref, payload: { userId: candidate.userId, role: roleOf(candidate), move } },
      {
        onSuccess: () => {
          setMoving(null);
          notifications.show({
            message: t(move ? 'notifications.memberMoved' : 'notifications.memberAdded', {
              player: nameOf(candidate),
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

  const stateBadge = (entry: NightMember) => {
    const label =
      entry.state === 'late' && entry.lateTime
        ? t('nights.state.lateAt', { time: entry.lateTime })
        : t(`nights.state.${entry.state}`);
    const badge = (
      <Badge color={STATE_COLORS[entry.state]} variant="light" size="sm" style={{ flexShrink: 0 }}>
        {label}
      </Badge>
    );
    if (!entry.conflict) return badge;
    const { otherGroup, otherSession } = entry.conflict;
    return (
      <Tooltip
        multiline
        maw={320}
        label={t('members.conflictTooltip', {
          session: sessionLabel(entry.conflict.session),
          group: `${otherGroup.raid.name} — ${otherGroup.name}`,
          other: sessionLabel(otherSession),
        })}
      >
        {badge}
      </Tooltip>
    );
  };

  /** Inscrit d'office avec le groupe, sans créneau déclaré ce soir-là. */
  const lacksSlot = (entry: NightMember) =>
    !entry.hasSlot &&
    (entry.state === 'present' || entry.state === 'unanswered') &&
    (knowsAllAvailabilities || entry.member.userId === currentUserId);

  return (
    <Card withBorder radius="md" padding="md" data-testid={`raid-group-${group.id}`}>
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <div style={{ minWidth: 0 }}>
            <Group gap="xs">
              <Text fw={700} size="lg" lineClamp={1}>
                {group.raid.name} · {group.name}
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
            <Group gap="xs" wrap="nowrap">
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
            </Group>
          )}
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 4, md: 7 }} spacing="xs">
          {weekDays(group.weekStart).map((day) => {
            const sessions = group.sessions.filter((candidate) => candidate.date === day);
            const available = availableCountOn(day, slotsByUser);
            const dayLabel = dayjs(day).format('ddd D MMM');
            return (
              <Stack
                key={day}
                gap={6}
                p={8}
                data-testid={`day-${day}`}
                style={{
                  borderRadius: 8,
                  background: 'var(--mantine-color-dark-6)',
                  border: '1px solid var(--mantine-color-dark-4)',
                  opacity: day < today && sessions.length === 0 ? 0.5 : 1,
                }}
              >
                <Group justify="space-between" wrap="nowrap" gap={4}>
                  <Text size="xs" fw={600} tt="capitalize">
                    {dayLabel}
                  </Text>
                  {canManage && day >= today && (
                    <Tooltip label={t('nights.plan', { day: dayLabel })}>
                      <ActionIcon
                        size="xs"
                        variant="subtle"
                        aria-label={t('nights.plan', { day: dayLabel })}
                        onClick={() => onAddSession(group, day)}
                      >
                        <IconPlus size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>

                {sessions.map((candidate) => {
                  const night = rosters.get(candidate.id);
                  const selected = candidate.id === session?.id;
                  return (
                    <UnstyledButton
                      key={candidate.id}
                      aria-pressed={selected}
                      data-testid={`night-${candidate.id}`}
                      onClick={() => setChosenSessionId(candidate.id)}
                      p={6}
                      style={{
                        borderRadius: 6,
                        background: selected
                          ? 'var(--mantine-color-grape-light)'
                          : 'var(--mantine-color-dark-5)',
                        border: `1px solid ${
                          selected ? 'var(--mantine-color-grape-6)' : 'transparent'
                        }`,
                      }}
                    >
                      <Text size="xs" fw={600}>
                        {candidate.startTime} – {candidate.endTime}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t('nights.ready', {
                          ready: night?.ready ?? 0,
                          total: group.members.length,
                        })}
                      </Text>
                      {!!night?.candidates.length && (
                        <Text size="xs" c="grape.3">
                          {t('nights.candidates', { count: night.candidates.length })}
                        </Text>
                      )}
                    </UnstyledButton>
                  );
                })}

                {sessions.length === 0 && knowsAllAvailabilities && (
                  <Text size="xs" c={available > 0 ? 'grape.3' : 'dimmed'}>
                    {t('nights.available', { count: available })}
                  </Text>
                )}
              </Stack>
            );
          })}
        </SimpleGrid>

        {session ? (
          <Group justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text fw={600} tt="capitalize">
                {sessionLabel(session)}
              </Text>
              <Text size="xs" c="dimmed" lineClamp={1}>
                {session.title}
              </Text>
            </div>
            {canManage && (
              <Tooltip label={t('sessions.unlink')}>
                <ActionIcon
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
                  <IconPlugConnectedX size={16} />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
        ) : (
          <Text size="sm" c="dimmed">
            {t(canManage ? 'nights.noneAdmin' : 'sessions.none')}
          </Text>
        )}

        <SimpleGrid cols={{ base: 1, md: session ? 2 : 1 }} spacing="lg">
          <Stack gap="xs">
            <Text size="sm" fw={600}>
              {t('nights.inGroup', { count: group.members.length })}
            </Text>
            {group.members.length === 0 && (
              <Text size="sm" c="dimmed">
                {t('groups.noMembers')}
              </Text>
            )}
            {ROLES.map((role) => {
              const members = group.members.filter((member) => member.role === role);
              if (members.length === 0) return null;
              return (
                <Stack key={role} gap={4}>
                  <Divider
                    label={`${t(`roles.${role}`)} (${members.length})`}
                    labelPosition="left"
                  />
                  {members.map((member) => {
                    const entry = nightMembers.get(member.userId);
                    return (
                      <Group
                        key={member.id}
                        justify="space-between"
                        wrap="nowrap"
                        gap="xs"
                        data-testid={`member-${member.userId}`}
                      >
                        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                          <PlayerName
                            player={playersById.get(member.userId)}
                            fallback={t('members.unknown')}
                          />
                          {entry && stateBadge(entry)}
                          {entry && lacksSlot(entry) && (
                            <Tooltip multiline maw={280} label={t('nights.noSlotHelp')}>
                              <Badge
                                color="gray"
                                variant="outline"
                                size="sm"
                                style={{ flexShrink: 0 }}
                              >
                                {t('nights.noSlot')}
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
                                aria-label={playersById.get(member.userId)?.name ?? member.userId}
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
            })}
          </Stack>

          {session && roster && (
            <Stack gap="xs">
              <div>
                <Text size="sm" fw={600}>
                  {t('nights.candidatesTitle', { count: roster.candidates.length })}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('nights.candidatesHelp')}
                </Text>
              </div>
              {roster.candidates.length === 0 && (
                <Text size="sm" c="dimmed">
                  {t('nights.noCandidates')}
                </Text>
              )}
              {roster.candidates.map((candidate) => (
                <Group
                  key={candidate.userId}
                  justify="space-between"
                  wrap="nowrap"
                  gap="sm"
                  px="xs"
                  py={6}
                  data-testid={`night-candidate-${candidate.userId}`}
                  style={{ borderRadius: 6, backgroundColor: 'var(--mantine-color-dark-6)' }}
                >
                  <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                    <PlayerName player={candidate.player} fallback={t('members.unknown')} />
                    <Group gap={4}>
                      <Badge
                        size="xs"
                        variant="light"
                        color={candidate.source === 'signup' ? 'green' : 'grape'}
                      >
                        {candidate.lateTime
                          ? t('nights.source.signupLate', { time: candidate.lateTime })
                          : t(`nights.source.${candidate.source}`)}
                      </Badge>
                      {candidate.assignedTo && (
                        <Badge size="xs" variant="light" color="orange">
                          {t('picker.elsewhere', { group: candidate.assignedTo.name })}
                        </Badge>
                      )}
                    </Group>
                  </Stack>
                  {canManage && (
                    <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
                      <Select
                        size="xs"
                        w={110}
                        aria-label={nameOf(candidate)}
                        allowDeselect={false}
                        data={ROLES.map((role) => ({ value: role, label: t(`roles.${role}_one`) }))}
                        value={roleOf(candidate)}
                        onChange={(role) =>
                          role &&
                          setRoles((current) => ({
                            ...current,
                            [candidate.userId]: role as RaidGroupRole,
                          }))
                        }
                      />
                      {candidate.assignedTo ? (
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
                            addMember.variables?.payload.userId === candidate.userId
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
          )}
        </SimpleGrid>
      </Stack>

      <Modal
        opened={!!moving}
        onClose={() => setMoving(null)}
        title={t('picker.moveTitle', { player: moving ? nameOf(moving) : '' })}
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            {t('picker.moveText', {
              player: moving ? nameOf(moving) : '',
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
    </Card>
  );
}
