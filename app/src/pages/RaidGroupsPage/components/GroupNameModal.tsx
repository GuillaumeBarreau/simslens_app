import { Button, Group, Modal, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

interface GroupNameModalProps {
  opened: boolean;
  title: string;
  submitLabel: string;
  initialName: string;
  initialNote: string;
  loading: boolean;
  onSubmit: (values: { name: string; note: string }) => void;
  onClose: () => void;
}

/** Nom et note d'un groupe : création comme renommage. */
export default function GroupNameModal({
  opened,
  title,
  submitLabel,
  initialName,
  initialNote,
  loading,
  onSubmit,
  onClose,
}: GroupNameModalProps) {
  const { t } = useTranslation('raidGroups');
  const form = useForm({
    initialValues: { name: initialName, note: initialNote },
    validate: { name: (value) => (value.trim() ? null : true) },
  });

  useEffect(() => {
    if (opened) form.setValues({ name: initialName, note: initialNote });
    // Les valeurs sont lues à l'ouverture seulement. `form` change à chaque rendu,
    // et le nom proposé se recalcule quand les groupes se rechargent : en dépendre
    // effacerait la saisie en cours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  return (
    <Modal opened={opened} onClose={onClose} title={title}>
      <form onSubmit={form.onSubmit((values) => onSubmit({ ...values, name: values.name.trim() }))}>
        <Stack gap="md">
          <TextInput
            label={t('createModal.name')}
            maxLength={60}
            data-autofocus
            {...form.getInputProps('name')}
          />
          <Textarea
            label={t('createModal.note')}
            maxLength={500}
            autosize
            minRows={2}
            {...form.getInputProps('note')}
          />
          <Group justify="flex-end">
            <Button type="submit" loading={loading}>
              {submitLabel}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
