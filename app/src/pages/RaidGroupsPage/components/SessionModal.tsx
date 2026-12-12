import { Button, Group, Modal, Select, Stack, Text, TextInput } from '@mantine/core';
import { TimePicker } from '@mantine/dates';
import { useForm } from '@mantine/form';
import dayjs from 'dayjs';
import { usePlanRaidGroupSession } from 'hooks/queries';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { RaidWithDifficulties } from 'types/raid';
import type { RaidGroup } from 'types/raidGroup.types';

import { weekDays } from '../raidGroups';
import { notifyRaidGroupError } from './notifyError';

interface SessionModalProps {
  /** Groupe dont on planifie une soirée ; `null` ferme la fenêtre. */
  group: RaidGroup | null;
  /** Raid du groupe, avec ses difficultés (choix proposé s'il y en a plusieurs). */
  raid?: RaidWithDifficulties | null;
  onClose: () => void;
}

/**
 * Planifie une soirée du groupe : un événement du calendrier réservé à ses
 * membres, qui y sont inscrits d'office (SIMS-098).
 */
export default function SessionModal({ group, raid, onClose }: SessionModalProps) {
  const { t } = useTranslation('raidGroups');
  const planSession = usePlanRaidGroupSession();
  const difficulties = raid?.raid_difficulties ?? [];

  const form = useForm({
    initialValues: { title: '', date: '', startTime: '20:00', endTime: '23:00', difficultyId: '' },
    validate: {
      title: (value) => (value.trim() ? null : true),
      date: (value) => (value ? null : true),
      endTime: (value, values) => (value === values.startTime ? t('sessions.sameTimes') : null),
    },
  });

  // Réinitialise le formulaire à chaque ouverture, sur le premier jour à
  // venir de la semaine qui n'a pas encore de soirée.
  useEffect(() => {
    if (!group) return;
    const planned = new Set(group.sessions.map((s) => s.date));
    const today = dayjs().format('YYYY-MM-DD');
    const firstFreeDay = weekDays(group.weekStart).find((day) => day >= today && !planned.has(day));
    form.setValues({
      title: `${group.raid.name} — ${group.name}`,
      date: firstFreeDay ?? group.weekStart,
      startTime: '20:00',
      endTime: '23:00',
      difficultyId: difficulties[0] ? String(difficulties[0].id) : '',
    });
    form.clearErrors();
    // `form` et `group` changent à chaque rendu ou rechargement : en dépendre
    // effacerait la saisie en cours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group?.id]);

  if (!group) return null;

  const handleSubmit = (values: typeof form.values) => {
    planSession.mutate(
      {
        realmId: group.realmId,
        groupId: group.id,
        title: values.title.trim(),
        date: values.date,
        startTime: values.startTime,
        endTime: values.endTime,
        raidDifficultyId: values.difficultyId ? Number(values.difficultyId) : undefined,
      },
      { onSuccess: onClose, onError: (error: unknown) => notifyRaidGroupError(t, error) },
    );
  };

  return (
    <Modal opened onClose={onClose} title={t('sessions.addTitle', { name: group.name })}>
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack gap="md">
          <TextInput label={t('sessions.name')} maxLength={200} {...form.getInputProps('title')} />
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
          {difficulties.length > 1 && (
            <Select
              label={t('sessions.difficulty')}
              data={difficulties.map((difficulty) => ({
                value: String(difficulty.id),
                label: difficulty.difficulty,
              }))}
              allowDeselect={false}
              {...form.getInputProps('difficultyId')}
            />
          )}
          <Text size="xs" c="dimmed">
            {t('sessions.hint')}
          </Text>
          <Group justify="flex-end">
            <Button type="submit" loading={planSession.isPending}>
              {t('sessions.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
