import { Button, Group, Modal, Select, Stack, Text } from '@mantine/core';
import { TimePicker } from '@mantine/dates';
import { useForm } from '@mantine/form';
import dayjs from 'dayjs';
import { useAddRaidGroupSession, useUpdateRaidGroupSession } from 'hooks/queries';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { RaidGroup, RaidGroupSession } from 'types/raidGroup.types';

import { weekDays } from '../raidGroups';
import { notifyRaidGroupError } from './notifyError';

interface SessionModalProps {
  /** Groupe dont on planifie une session ; `null` ferme la fenêtre. */
  group: RaidGroup | null;
  /** Session à modifier ; absente pour une nouvelle session. */
  session?: RaidGroupSession | null;
  onClose: () => void;
}

export default function SessionModal({ group, session, onClose }: SessionModalProps) {
  const { t } = useTranslation('raidGroups');
  const addSession = useAddRaidGroupSession();
  const updateSession = useUpdateRaidGroupSession();

  const form = useForm({
    initialValues: { date: '', startTime: '20:00', endTime: '23:00' },
    validate: {
      date: (value) => (value ? null : true),
      endTime: (value, values) => (value === values.startTime ? t('sessions.sameTimes') : null),
    },
  });

  // Réinitialise le formulaire à chaque ouverture, sur la session ou sur le
  // premier jour à venir de la semaine qui n'en a pas encore.
  useEffect(() => {
    if (!group) return;
    const planned = new Set(group.sessions.map((s) => s.date));
    const today = dayjs().format('YYYY-MM-DD');
    const firstFreeDay = weekDays(group.weekStart).find((day) => day >= today && !planned.has(day));
    form.setValues({
      date: session?.date ?? firstFreeDay ?? group.weekStart,
      startTime: session?.startTime ?? '20:00',
      endTime: session?.endTime ?? '23:00',
    });
    form.clearErrors();
    // `form` et `group` changent à chaque rendu ou rechargement : en dépendre
    // effacerait la saisie en cours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group?.id, session?.id]);

  if (!group) return null;

  const handleSubmit = (values: typeof form.values) => {
    const ref = { groupId: group.id, realmId: group.realmId };
    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => notifyRaidGroupError(t, error),
    };
    if (session) updateSession.mutate({ ...ref, sessionId: session.id, payload: values }, options);
    else addSession.mutate({ ...ref, payload: values }, options);
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={t(session ? 'sessions.editTitle' : 'sessions.addTitle', { name: group.name })}
    >
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack gap="md">
          <Select
            label={t('sessions.day')}
            data={weekDays(group.weekStart).map((day) => ({
              value: day,
              label: dayjs(day).format('dddd D MMMM'),
            }))}
            allowDeselect={false}
            {...form.getInputProps('date')}
          />
          <Group grow align="flex-start">
            <TimePicker label={t('sessions.start')} {...form.getInputProps('startTime')} />
            <TimePicker label={t('sessions.end')} {...form.getInputProps('endTime')} />
          </Group>
          <Text size="xs" c="dimmed">
            {t('sessions.hint')}
          </Text>
          <Group justify="flex-end">
            <Button type="submit" loading={addSession.isPending || updateSession.isPending}>
              {t('sessions.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
