import {
  Alert,
  Button,
  Container,
  Divider,
  Group,
  Select,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconRefresh, IconUserPlus } from '@tabler/icons-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getGameVersion, hasFeature } from 'config/gameVersions';
import { useBlizzardCharacters, useUserRealm } from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { claimBnetCharacter } from 'services/api';
import type { BlizzardCharacter } from 'types/blizzard.types';

import { useAuth } from '../../contexts/AuthContext';
import type { SyncCharacter } from './components/AvailableCharactersList';
import { AvailableCharactersList } from './components/AvailableCharactersList';
import { LinkedRealmsList } from './components/LinkedRealmsList';
import { NoGuildAlert } from './components/NoGuildAlert';
import { SyncLoading } from './components/SyncLoading';

const SyncCharactersPage: React.FC = () => {
  const { user, refetchUser, setSelectedCharacter } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useTranslation('sync');

  React.useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ['blizzard', 'characters'] });
    refetchUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Version choisie dans le sélecteur ; région : celle de la guilde de
  // l'utilisateur dans cette version, modifiable.
  const gameVersion = useGameVersion();
  const version = getGameVersion(gameVersion);
  const canSync = hasFeature(gameVersion, 'blizzardCharacterSync');
  const { data: realm, isLoading: isRealmLoading } = useUserRealm(
    user?.id ? String(user.id) : null,
  );
  const [chosenRegion, setChosenRegion] = React.useState<string | null>(null);
  const realmRegion = realm?.region?.toUpperCase();
  const region =
    chosenRegion ??
    (realmRegion && version.regions.includes(realmRegion) ? realmRegion : version.regions[0]);

  const {
    data: bnetCharacters,
    isLoading: isCharactersLoading,
    error,
    refetch,
  } = useBlizzardCharacters({ gameVersion, region }, { enabled: canSync && !isRealmLoading });
  const isLoading = isRealmLoading || isCharactersLoading;

  const linkMutation = useMutation({
    mutationFn: (character: BlizzardCharacter) => {
      return claimBnetCharacter(
        character.name,
        character.realm.slug,
        character.realm?.region?.toUpperCase() || region,
        { surname: character.surname, gameVersion },
      );
    },
    onSuccess: async (data) => {
      notifications.show({
        title: 'Success',
        message: 'Character linked successfully!',
        color: 'green',
      });

      queryClient.invalidateQueries({ queryKey: ['characters'] });
      queryClient.invalidateQueries({ queryKey: ['blizzard', 'characters'] });
      queryClient.invalidateQueries({ queryKey: ['realm'] });

      await refetchUser();

      if (data?.characterId) {
        setSelectedCharacter(data.characterId);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (err) => {
      notifications.show({
        title: 'Error',
        message: err?.message || 'Failed to link character.',
        color: 'red',
      });
    },
  });

  if (!canSync) {
    return (
      <Container size="lg" py="xl">
        <Alert color="gray" title={t('page.title')}>
          {t('common:game_version.feature_unavailable', { version: version.label })}
        </Alert>
      </Container>
    );
  }

  if (isLoading) {
    return <SyncLoading />;
  }

  const charsArray = Array.isArray(bnetCharacters) ? bnetCharacters : [];

  // Liaison et présence en base : calculées par le serveur pour cette version
  // (nom + royaume, ou nom + nom de famille dans une version sans royaume).
  // Un personnage lié porte la guilde de la base, sinon celle de Battle.net.
  const processedChars: SyncCharacter[] = charsArray.map((char) => ({
    ...char,
    guildName: char.guildName || char.guild?.name || null,
    isLinked: char.isLinked && !!char.guildName,
  }));

  const linkedChars = processedChars.filter((c) => c.isLinked);
  const availableChars = processedChars.filter((c) => !c.isLinked);

  const isGuestUser = (user?.guestRealms?.length ?? 0) > 0 && linkedChars.length === 0;

  const sortedAvailable = [...availableChars]
    // Filter out characters that are neither In DB nor Guild Verified (Strict Filter per user request)
    // Exception: guests bypass the guild filter since their character isn't in the guild
    .filter(
      (c) =>
        isGuestUser ||
        c.existsInDb ||
        c.matchRealm ||
        (realm?.guildName && c.guildName?.toLowerCase() === realm.guildName.toLowerCase()),
    )
    .sort((a, b) => {
      if (realm?.guildName) {
        const realmGuild = realm.guildName.toLowerCase();
        const aGuild = a.guildName?.toLowerCase();
        const bGuild = b.guildName?.toLowerCase();

        const aMatch = aGuild === realmGuild;
        const bMatch = bGuild === realmGuild;
        if (aMatch && !bMatch) return -1;
        if (!aMatch && bMatch) return 1;
      }

      return b.level - a.level;
    });

  const showNoGuildAlert =
    linkedChars.length === 0 && sortedAvailable.length === 0 && charsArray.length > 0;

  return (
    <Container size="lg" py="xl" h={showNoGuildAlert ? '80vh' : 'auto'}>
      <Stack gap="xl" h="100%" justify={showNoGuildAlert ? 'center' : 'flex-start'}>
        {!showNoGuildAlert && linkedChars.length === 0 && (
          <Alert
            color={isGuestUser ? 'teal' : 'blue'}
            title={isGuestUser ? 'Lier un personnage en tant que guest' : t('page.welcome_title')}
            icon={<IconUserPlus size={20} />}
          >
            {isGuestUser
              ? 'Tu es invité(e) sur ce realm. Sélectionne le personnage que tu souhaites utiliser pour les raids et les événements.'
              : t('page.welcome_message')}
          </Alert>
        )}

        {!showNoGuildAlert && (
          <Group justify="space-between">
            <div>
              <Title order={2}>{t('page.title')}</Title>
              <Text c="dimmed">{t('page.subtitle', { version: version.label })}</Text>
              {t(`page.version_hint.${gameVersion}`, { defaultValue: '' }) && (
                <Text c="dimmed" size="sm">
                  {t(`page.version_hint.${gameVersion}`)}
                </Text>
              )}
            </div>
            <Group gap="xs" align="flex-end">
              <Select
                aria-label={t('page.region')}
                size="sm"
                w={90}
                allowDeselect={false}
                data={version.regions}
                value={region}
                onChange={(value) => value && setChosenRegion(value)}
              />
              <Button
                leftSection={<IconRefresh size={16} />}
                variant="default"
                onClick={() => refetch()}
                loading={isLoading}
              >
                {t('page.refresh')}
              </Button>
            </Group>
          </Group>
        )}

        {error ? (
          <Alert color="red" title={t('page.error_title')}>
            {error.message || t('page.error_fetch_failed')}
          </Alert>
        ) : (
          <>
            {showNoGuildAlert ? (
              <NoGuildAlert guildName={realm?.guildName} onRefresh={() => refetch()} />
            ) : (
              <>
                <LinkedRealmsList linkedChars={linkedChars} />

                {linkedChars.length > 0 && <Divider my="sm" />}

                <AvailableCharactersList
                  characters={sortedAvailable}
                  realm={realm}
                  onLink={(char) => linkMutation.mutate(char)}
                  isLinking={linkMutation.isPending}
                />
              </>
            )}
          </>
        )}
      </Stack>
    </Container>
  );
};

export default SyncCharactersPage;
