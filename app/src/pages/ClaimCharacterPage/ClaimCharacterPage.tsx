import {
  Alert,
  Button,
  Center,
  Container,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconInfoCircle } from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from 'contexts';
import { useClaimWithInvite, useClassSpecializations } from 'hooks/queries';
import { useSpecializationLabel } from 'hooks/useSpecializationLabel';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { specializationsOfClass } from 'utils/specializations';

/**
 * Liaison d'un personnage par le code d'invitation de sa guilde, sans
 * Battle.net, dans les versions qui la proposent (fonctionnalité
 * inviteCharacterClaim, WoW Forever) ; un officier valide la demande
 * (docs/game-versions/forever.md).
 */
export default function ClaimCharacterPage() {
  const { t } = useTranslation('common');
  const specLabel = useSpecializationLabel();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refetchUser } = useAuth();
  const [searchParams] = useSearchParams();
  const { data: classes } = useClassSpecializations();
  const claim = useClaimWithInvite();
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    initialValues: {
      code: searchParams.get('code') ?? '',
      name: '',
      surname: '',
      class: '',
      specializationId: '',
    },
    validate: {
      code: (v) => (v.trim().length < 4 ? t('claim_character.validation.code') : null),
      name: (v) => (v.trim().length < 2 ? t('claim_character.validation.name') : null),
      surname: (v) => (v.trim().length < 2 ? t('claim_character.validation.surname') : null),
      class: (v) => (!v ? t('claim_character.validation.class') : null),
    },
  });

  const specs = specializationsOfClass(classes, form.values.class);

  const submit = form.onSubmit((values) => {
    setError(null);
    claim.mutate(
      {
        code: values.code.trim(),
        name: values.name.trim(),
        surname: values.surname.trim(),
        class: values.class,
        ...(values.specializationId ? { specializationId: Number(values.specializationId) } : {}),
      },
      {
        onSuccess: async (result) => {
          notifications.show({
            color: 'green',
            title: t('claim_character.success_title'),
            message: t(
              result.status === 'pending'
                ? 'claim_character.success_pending'
                : 'claim_character.success_approved',
              { guild: result.realm.guildName },
            ),
          });
          await refetchUser();
          await queryClient.invalidateQueries({ queryKey: ['realm', 'check'] });
          navigate('/redirect');
        },
        // L'intercepteur d'apiClient rejette avec le corps de la réponse ({ message }).
        onError: (err) =>
          setError((err as { message?: string })?.message || t('claim_character.error')),
      },
    );
  });

  return (
    <Center w="100%" py={40}>
      <Container size={460}>
        <Title ta="center">{t('claim_character.title')}</Title>
        <Text c="dimmed" size="sm" ta="center" mt={5}>
          {t('claim_character.subtitle')}
        </Text>

        <Alert mt="md" color="blue" icon={<IconInfoCircle size={16} />}>
          {t('claim_character.why')}
        </Alert>

        <Paper withBorder shadow="md" p={30} mt="md" radius="md">
          <form onSubmit={submit}>
            <Stack>
              <TextInput
                label={t('claim_character.code')}
                description={t('claim_character.code_help')}
                required
                {...form.getInputProps('code')}
              />
              <Group grow>
                <TextInput
                  label={t('claim_character.name')}
                  required
                  {...form.getInputProps('name')}
                />
                <TextInput
                  label={t('claim_character.surname')}
                  required
                  {...form.getInputProps('surname')}
                />
              </Group>
              <Select
                label={t('claim_character.class')}
                required
                data={(classes ?? []).map((c) => ({
                  value: c.name,
                  label: t(`roster:classes.${c.name}`, { defaultValue: c.name }),
                }))}
                {...form.getInputProps('class')}
                onChange={(value) => {
                  form.setFieldValue('class', value ?? '');
                  form.setFieldValue('specializationId', '');
                }}
              />
              <Select
                label={t('claim_character.spec')}
                disabled={specs.length === 0}
                clearable
                data={specs.map((s) => ({ value: String(s.id), label: specLabel(s.name) }))}
                {...form.getInputProps('specializationId')}
              />
              <Button type="submit" loading={claim.isPending} color="brand.5" mt="md">
                {t('claim_character.submit')}
              </Button>
            </Stack>
          </form>
        </Paper>

        {error && (
          <Alert color="red" mt="md" withCloseButton onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
      </Container>
    </Center>
  );
}
