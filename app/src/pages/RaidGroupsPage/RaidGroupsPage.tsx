import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconArchive,
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconPlus,
  IconUsersGroup,
} from '@tabler/icons-react';
import { useAuth, useRealmAccess } from 'contexts';
import dayjs from 'dayjs';
import {
  useCharacters,
  useCopyPreviousRaidWeek,
  useCreateRaidGroup,
  useDeleteRaidGroup,
  useDungeonAvailabilities,
  useRaidGroups,
  useRaids,
  useUpdateRaidGroup,
  useUserRealm,
} from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useRouteParams } from 'hooks/useRouteParams';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RaidGroup } from 'types/raidGroup.types';

import CreateEventModal from '../CalendarPage/components/CreateEventModal';
import AvailabilityModal from '../DungeonsPage/components/AvailabilityModal';
import GroupNameModal from './components/GroupNameModal';
import { notifyRaidGroupError } from './components/notifyError';
import PlayerPickerModal from './components/PlayerPickerModal';
import RaidGroupPanel from './components/RaidGroupPanel';
import {
  buildPlayers,
  isPastWeek,
  nextGroupName,
  raidSlotsByUser,
  raidWeekStart,
  shiftWeek,
  weekDays,
} from './raidGroups';

export default function RaidGroupsPage() {
  const { t } = useTranslation('raidGroups');
  const { user } = useAuth();
  const userId = user?.id ? String(user.id) : null;
  const { canEditAll } = useRealmAccess();
  const { data: realm } = useUserRealm(userId);
  const realmId = realm?.id ?? 0;
  const gameVersion = useGameVersion();
  const { extension, season } = useRouteParams();

  const currentWeek = raidWeekStart(dayjs());
  const [weekStart, setWeekStart] = useState(currentWeek);
  const [chosenRaidId, setChosenRaidId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [pickerGroupId, setPickerGroupId] = useState<number | null>(null);
  const [sessionGroupId, setSessionGroupId] = useState<number | null>(null);
  /** Jour choisi dans le bandeau de la semaine pour la soirée à planifier. */
  const [sessionDay, setSessionDay] = useState<string | null>(null);
  const [chosenGroupId, setChosenGroupId] = useState<number | null>(null);
  const [availabilityDay, setAvailabilityDay] = useState<string | null>(null);

  // Retail : les raids de la saison en cours. Forever : tous les raids sortis.
  const { data: allRaids = [] } = useRaids(
    extension,
    gameVersion === 'retail' ? season : undefined,
  );
  // `status` (raids annoncés de WoW Forever) est servi par l'API, hors du schéma front.
  const raids = useMemo(
    () => allRaids.filter((raid) => (raid as { status?: string }).status !== 'upcoming'),
    [allRaids],
  );
  // Un raid choisi qui n'est plus proposé (autre extension, autre saison) est
  // oublié : sinon la page filtrerait sur un raid absent, sans sélection possible.
  const raidId = raids.some((candidate) => candidate.id === chosenRaidId)
    ? chosenRaidId
    : (raids[0]?.id ?? null);
  const raid = raids.find((candidate) => candidate.id === raidId) ?? null;

  const { data: characters = [] } = useCharacters(realmId || undefined);
  const { data: weekGroups = [] } = useRaidGroups(realmId, weekStart);

  const days = useMemo(() => weekDays(weekStart), [weekStart]);
  // Un officier voit les disponibilités de toute la guilde, un joueur les siennes.
  const availabilityFilters = useMemo(
    () => ({
      realmId,
      userId: canEditAll ? undefined : (userId ?? undefined),
      startDate: dayjs(weekStart).startOf('day').toISOString(),
      endDate: dayjs(weekStart).add(6, 'day').endOf('day').toISOString(),
    }),
    [realmId, canEditAll, userId, weekStart],
  );
  const { data: availabilities = [] } = useDungeonAvailabilities(availabilityFilters);

  const players = useMemo(() => buildPlayers(characters), [characters]);
  const slotsByUser = useMemo(
    () => raidSlotsByUser(availabilities, weekStart),
    [availabilities, weekStart],
  );

  const groups = weekGroups.filter((group) => group.raidId === raidId);
  const archived = isPastWeek(weekStart);
  const canManage = canEditAll && !archived;
  const findGroup = (id: number | null): RaidGroup | null =>
    weekGroups.find((group) => group.id === id) ?? null;
  // Un seul groupe à l'écran : celui choisi, sinon le sien, sinon le premier.
  const shownGroup =
    groups.find((group) => group.id === chosenGroupId) ??
    groups.find((group) => group.members.some((member) => member.userId === userId)) ??
    groups[0] ??
    null;

  const createGroup = useCreateRaidGroup();
  const updateGroup = useUpdateRaidGroup();
  const deleteGroup = useDeleteRaidGroup();
  const renaming = findGroup(renamingId);
  const deleting = findGroup(deletingId);
  const sessionGroup = findGroup(sessionGroupId);
  const copyPreviousWeek = useCopyPreviousRaidWeek();

  const myAvailabilities = availabilities.filter(
    (availability) => availability.type === 'RAID' && String(availability.userId) === userId,
  );
  const mySlots = (userId && slotsByUser.get(userId)) || [];

  return (
    <Container mt="xl" mb="xl" size="xl">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-start">
          <Group gap="md">
            <ThemeIcon
              size="xl"
              variant="gradient"
              gradient={{ from: 'grape.5', to: 'grape.8' }}
              radius="md"
            >
              <IconUsersGroup size={28} />
            </ThemeIcon>
            <div>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                {t('subtitle')}
              </Text>
              <Title order={2}>{t('title')}</Title>
            </div>
          </Group>
        </Group>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Flex justify="space-between" align="center" gap="md" wrap="wrap">
            <Button
              variant="subtle"
              leftSection={<IconChevronLeft size={18} />}
              onClick={() => setWeekStart(shiftWeek(weekStart, -1))}
            >
              {t('week.previous')}
            </Button>
            <Stack gap={4} align="center">
              <Text size="xl" fw={700} ta="center">
                {t('week.label', {
                  start: dayjs(weekStart).format('D MMM'),
                  end: dayjs(weekStart).add(6, 'day').format('D MMM YYYY'),
                })}
              </Text>
              {weekStart === currentWeek ? (
                <Badge color="green" variant="light">
                  {t('week.current')}
                </Badge>
              ) : (
                <Group gap="xs">
                  {archived && (
                    <Badge color="gray" variant="light" leftSection={<IconArchive size={12} />}>
                      {t('week.archived')}
                    </Badge>
                  )}
                  <Button
                    variant="subtle"
                    size="compact-xs"
                    onClick={() => setWeekStart(currentWeek)}
                  >
                    {t('week.backToCurrent')}
                  </Button>
                </Group>
              )}
            </Stack>
            <Button
              variant="subtle"
              rightSection={<IconChevronRight size={18} />}
              onClick={() => setWeekStart(shiftWeek(weekStart, 1))}
            >
              {t('week.next')}
            </Button>
          </Flex>
        </Card>

        {archived ? (
          <Alert color="gray" icon={<IconArchive size={18} />}>
            {t('week.archivedNotice')}
          </Alert>
        ) : (
          <Card shadow="sm" padding="md" radius="md" withBorder>
            <Stack gap="xs">
              <div>
                <Text fw={600}>{t('myAvailability.title')}</Text>
                <Text size="xs" c="dimmed">
                  {t('myAvailability.hint')}
                </Text>
              </div>
              <SimpleGrid cols={{ base: 2, sm: 4, md: 7 }} spacing="xs">
                {days.map((day) => {
                  const slots = mySlots.filter((slot) => slot.date === day);
                  const past = dayjs(day).isBefore(dayjs(), 'day');
                  return (
                    <Box
                      key={day}
                      component="button"
                      type="button"
                      disabled={past}
                      onClick={() => setAvailabilityDay(day)}
                      data-testid={`availability-${day}`}
                      style={{
                        textAlign: 'left',
                        padding: 8,
                        borderRadius: 8,
                        cursor: past ? 'default' : 'pointer',
                        opacity: past ? 0.5 : 1,
                        color: 'inherit',
                        font: 'inherit',
                        background: 'var(--mantine-color-dark-6)',
                        border: `1px solid ${
                          slots.length > 0
                            ? 'var(--mantine-color-grape-6)'
                            : 'var(--mantine-color-dark-4)'
                        }`,
                      }}
                    >
                      <Text size="xs" fw={600} tt="capitalize">
                        {dayjs(day).format('ddd D MMM')}
                      </Text>
                      {slots.length === 0 ? (
                        <Text size="xs" c="dimmed">
                          {t('myAvailability.none')}
                        </Text>
                      ) : (
                        slots.map((slot) => (
                          <Text key={`${slot.startTime}-${slot.endTime}`} size="xs" c="grape.3">
                            {slot.startTime} – {slot.endTime}
                          </Text>
                        ))
                      )}
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Stack>
          </Card>
        )}

        {raids.length === 0 ? (
          <Alert color="gray">{t('raid.none')}</Alert>
        ) : (
          <Group justify="space-between" align="flex-end">
            <Select
              label={t('raid.label')}
              placeholder={t('raid.placeholder')}
              w={320}
              allowDeselect={false}
              data={raids.map((candidate) => ({
                value: String(candidate.id),
                label: candidate.name,
              }))}
              value={raidId ? String(raidId) : null}
              onChange={(value) => setChosenRaidId(value ? Number(value) : null)}
            />
            {!archived && (
              <Text size="xs" c="dimmed" maw={420} ta="right">
                {t('week.resetNotice')}
              </Text>
            )}
          </Group>
        )}

        {raid && groups.length === 0 && (
          <Card withBorder radius="md" padding="xl">
            <Stack align="center" gap="xs">
              <Text fw={600}>{t('groups.emptyTitle')}</Text>
              <Text size="sm" c="dimmed">
                {t(canManage ? 'groups.emptyAdmin' : 'groups.emptyPlayer')}
              </Text>
              {canManage && (
                <Group gap="xs" mt="xs" justify="center">
                  <Button
                    variant="light"
                    leftSection={<IconPlus size={16} />}
                    onClick={() => setCreating(true)}
                  >
                    {t('groups.create')}
                  </Button>
                  <Button
                    variant="subtle"
                    leftSection={<IconCopy size={16} />}
                    loading={copyPreviousWeek.isPending}
                    onClick={() =>
                      copyPreviousWeek.mutate(
                        { realmId, raidId: raid.id, weekStart },
                        {
                          onSuccess: (copied) =>
                            notifications.show({
                              message: t('notifications.groupsCopied', { count: copied.length }),
                              color: 'green',
                            }),
                          onError: (error) => notifyRaidGroupError(t, error),
                        },
                      )
                    }
                  >
                    {t('groups.copyPrevious')}
                  </Button>
                </Group>
              )}
            </Stack>
          </Card>
        )}

        {shownGroup && (
          <>
            <Tabs
              value={String(shownGroup.id)}
              onChange={(value) => value && setChosenGroupId(Number(value))}
            >
              <Tabs.List>
                {groups.map((group) => (
                  <Tabs.Tab
                    key={group.id}
                    value={String(group.id)}
                    rightSection={
                      <Badge size="xs" variant="light" color="gray">
                        {group.members.length}
                      </Badge>
                    }
                  >
                    {group.name}
                  </Tabs.Tab>
                ))}
                {canManage && (
                  <Button
                    ml="auto"
                    size="compact-sm"
                    variant="subtle"
                    leftSection={<IconPlus size={14} />}
                    onClick={() => setCreating(true)}
                  >
                    {t('groups.new')}
                  </Button>
                )}
              </Tabs.List>
            </Tabs>

            <RaidGroupPanel
              // La soirée choisie et les rôles proposés repartent de zéro à chaque groupe.
              key={shownGroup.id}
              group={shownGroup}
              weekGroups={weekGroups}
              players={players}
              slotsByUser={slotsByUser}
              canManage={canManage && !shownGroup.closed}
              knowsAllAvailabilities={canEditAll}
              currentUserId={userId}
              onAddPlayers={(target) => setPickerGroupId(target.id)}
              onAddSession={(target, day) => {
                setSessionDay(day ?? null);
                setSessionGroupId(target.id);
              }}
              onRename={(target) => setRenamingId(target.id)}
              onDelete={(target) => setDeletingId(target.id)}
            />
          </>
        )}
      </Stack>

      <GroupNameModal
        opened={creating && !!raid}
        title={t('createModal.title', { raid: raid?.name })}
        submitLabel={t('createModal.submit')}
        initialName={raidId ? nextGroupName(weekGroups, raidId, t('groups.defaultName')) : ''}
        initialNote=""
        loading={createGroup.isPending}
        onClose={() => setCreating(false)}
        onSubmit={({ name, note }) => {
          if (!raidId) return;
          createGroup.mutate(
            { realmId, raidId, weekStart, name, note: note || undefined },
            {
              onSuccess: (created) => {
                setCreating(false);
                setChosenGroupId(created.id);
                notifications.show({ message: t('notifications.groupCreated'), color: 'green' });
              },
              onError: (error) => notifyRaidGroupError(t, error),
            },
          );
        }}
      />

      <GroupNameModal
        opened={!!renaming}
        title={t('createModal.renameTitle')}
        submitLabel={t('createModal.save')}
        initialName={renaming?.name ?? ''}
        initialNote={renaming?.note ?? ''}
        loading={updateGroup.isPending}
        onClose={() => setRenamingId(null)}
        onSubmit={({ name, note }) => {
          if (!renaming) return;
          updateGroup.mutate(
            { groupId: renaming.id, realmId, payload: { name, note: note || null } },
            {
              onSuccess: () => setRenamingId(null),
              onError: (error) => notifyRaidGroupError(t, error),
            },
          );
        }}
      />

      <Modal
        opened={!!deleting}
        onClose={() => setDeletingId(null)}
        title={t('deleteModal.title', { name: deleting?.name })}
        centered
      >
        <Stack gap="md">
          <Text size="sm">{t('deleteModal.text')}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeletingId(null)}>
              {t('deleteModal.cancel')}
            </Button>
            <Button
              color="red"
              loading={deleteGroup.isPending}
              onClick={() =>
                deleting &&
                deleteGroup.mutate(
                  { groupId: deleting.id, realmId },
                  {
                    onSuccess: () => {
                      setDeletingId(null);
                      notifications.show({
                        message: t('notifications.groupDeleted'),
                        color: 'green',
                      });
                    },
                    onError: (error) => {
                      setDeletingId(null);
                      notifyRaidGroupError(t, error);
                    },
                  },
                )
              }
            >
              {t('deleteModal.confirm')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <PlayerPickerModal
        // Recherche, filtre et rôles choisis repartent de zéro à chaque groupe.
        key={pickerGroupId ?? 'closed'}
        group={canManage ? findGroup(pickerGroupId) : null}
        groups={weekGroups}
        players={players}
        slotsByUser={slotsByUser}
        onClose={() => setPickerGroupId(null)}
      />

      {/* Une soirée de groupe est un événement du calendrier : même formulaire (SIMS-100). */}
      {realmId > 0 && (
        <CreateEventModal
          opened={canManage && !!sessionGroup}
          onClose={() => setSessionGroupId(null)}
          realmId={realmId}
          group={sessionGroup}
          groupDay={sessionDay}
        />
      )}

      {userId && realmId > 0 && (
        <AvailabilityModal
          mode="raid"
          opened={!!availabilityDay}
          onClose={() => setAvailabilityDay(null)}
          realmId={realmId}
          selectedDate={availabilityDay ? dayjs(availabilityDay).toDate() : null}
          dayAvailabilities={myAvailabilities.filter(
            (availability) => dayjs(availability.date).format('YYYY-MM-DD') === availabilityDay,
          )}
        />
      )}
    </Container>
  );
}
