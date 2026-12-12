import {
  Alert,
  Button,
  Center,
  Container,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GameVersionSelector } from 'components/GameVersionSelector';
import { type GameVersionId, getGameVersion, hasFeature } from 'config/gameVersions';
import { useAuth } from 'contexts';
import { useRegions } from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { createRealm } from 'services/api';

import { knownCreateRealmError } from './createRealmError';

interface Server {
  id: number;
  name: string;
  slug: string;
}

interface Region {
  id: number;
  name: string;
  servers: Server[];
}

const CreateRealmPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation('createRealm');
  const queryClient = useQueryClient();
  // Version choisie sur cette page : le sélecteur la change sans quitter le formulaire.
  const [gameVersion, setGameVersion] = useState<GameVersionId>(useGameVersion());
  // WoW Forever : pas de royaumes nommés, un ruleset (méga-royaume) par région.
  const usesRulesets = !!getGameVersion(gameVersion).rulesets;
  const { data } = useRegions(gameVersion);
  const regions = useMemo(() => (data as Region[]) || [], [data]);
  const [serverOptions, setServerOptions] = useState<{ value: string; label: string }[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createRealmMutation = useMutation({
    mutationFn: createRealm,
    onSuccess: () => {
      setErrorMessage(null);
      notifications.show({
        title: t('notifications.success_title'),
        message: t('notifications.success_message'),
        color: 'green',
        autoClose: 5000,
      });
      // Lier ses personnages Battle.net si la version le permet ; sinon
      // retour à l'accueil, qui ouvre la nouvelle guilde.
      if (hasFeature(gameVersion, 'blizzardCharacterSync')) {
        navigate('/sync');
      } else {
        void queryClient.invalidateQueries({ queryKey: ['realm', 'check'] });
        navigate('/redirect');
      }
    },
    onError: (rawError: unknown) => {
      // Corps d'erreur rejeté par l'intercepteur d'apiClient, ou erreur Axios brute.
      const error = rawError as {
        message?: string;
        error?: string;
        response?: { data?: { message?: string } };
      } | null;
      const message =
        knownCreateRealmError(rawError, t) ||
        error?.message ||
        error?.error ||
        error?.response?.data?.message ||
        t('notifications.error_message') ||
        'Failed to create realm';
      setErrorMessage(message);
      notifications.show({
        title: t('notifications.error_title'),
        message: message,
        color: 'red',
      });
    },
  });

  const form = useForm({
    initialValues: {
      guildName: '',
      server: '',
      region: '',
    },
    validate: {
      guildName: (value) => (value.length < 2 ? t('validation.guild_name_short') : null),
      server: (value) => (!value ? t('validation.error_message') : null),
      region: (value) => (!value ? t('validation.error_message') : null),
    },
  });

  // Changer de version vide le formulaire : régions et serveurs en dépendent.
  const changeGameVersion = (next: GameVersionId) => {
    setGameVersion(next);
    setErrorMessage(null);
    form.setValues({ server: '', region: '' });
  };

  useEffect(() => {
    const selectedRegion = regions.find((r) => r.name === form.values.region);
    if (selectedRegion) {
      const opts = selectedRegion.servers.map((s) => ({ value: s.slug, label: s.name }));
      setServerOptions(opts);
    } else {
      setServerOptions([]);
    }
  }, [form.values.region, regions]);

  const handleSubmit = (values: typeof form.values) => {
    console.log('Attempting to create realm with values:', values);
    if (!user) {
      console.error('User is missing in CreateRealmPage');
      notifications.show({
        title: t('notifications.error_title'),
        message: t('notifications.session_missing'),
        color: 'red',
      });
      return;
    }

    createRealmMutation.mutate({
      name: values.guildName,
      server: values.server,
      region: values.region,
      ownerId: user.id,
      gameVersion,
    });
  };

  return (
    <Center h="100vh" w="100%">
      <Container size={420} my={40}>
        <Title ta="center">{t('title')}</Title>
        <Text c="dimmed" size="sm" ta="center" mt={5}>
          {t('subtitle')}
        </Text>
        <Center mt="md">
          <GameVersionSelector size="sm" value={gameVersion} onChange={changeGameVersion} />
        </Center>

        <Paper withBorder shadow="md" p={30} mt={30} radius="md">
          <form
            onSubmit={form.onSubmit(handleSubmit, (errors) => {
              console.log('Form validation failed:', errors);
              setErrorMessage(t('validation.error_message'));
              notifications.show({
                title: t('validation.error_title'),
                message: t('validation.error_message'),
                color: 'red',
              });
            })}
          >
            <Stack>
              <TextInput
                label={t('form.guild_name')}
                placeholder={t('form.guild_name_placeholder')}
                required
                {...form.getInputProps('guildName')}
              />

              <Select
                label={t('form.region')}
                placeholder={t('form.region_placeholder')}
                data={regions.map((r) => ({ value: r.name, label: r.name }))}
                required
                {...form.getInputProps('region')}
              />

              <Select
                label={t(usesRulesets ? 'form.ruleset' : 'form.server')}
                placeholder={t(
                  usesRulesets ? 'form.ruleset_placeholder' : 'form.server_placeholder',
                )}
                description={usesRulesets ? t('form.ruleset_help') : undefined}
                data={serverOptions}
                required
                searchable
                disabled={!form.values.region}
                {...form.getInputProps('server')}
              />

              <Button
                fullWidth
                mt="xl"
                type="submit"
                loading={createRealmMutation.isPending}
                color="brand.5"
              >
                {t('form.create_btn')}
              </Button>
            </Stack>
          </form>
        </Paper>

        {errorMessage && (
          <Alert
            color="red"
            title="Error"
            withCloseButton
            onClose={() => setErrorMessage(null)}
            mt="md"
          >
            {errorMessage}
          </Alert>
        )}
      </Container>
    </Center>
  );
};

export default CreateRealmPage;
