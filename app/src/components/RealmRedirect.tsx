import {
  Button,
  Card,
  Center,
  Container,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconShield, IconSquarePlus, IconUserCheck, IconUsers } from '@tabler/icons-react';
import { GameVersionSelector } from 'components/GameVersionSelector';
import {
  charactersOfVersion,
  extensionsOf,
  gameVersionOfExtension,
  getGameVersion,
  hasFeature,
  homeExtensionOf,
  isRealmless,
} from 'config/gameVersions';
import { useAuth } from 'contexts';
import { useUserRealm } from 'hooks/queries';
import { useGameVersion } from 'hooks/useGameVersion';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';

/**
 * Accueil après connexion : ouvre la guilde de l'utilisateur dans la version
 * du jeu choisie (Retail ou WoW Forever), sinon propose de rejoindre ou de
 * créer une guilde dans cette version.
 */
const RealmRedirect: React.FC = () => {
  const { t } = useTranslation('common');
  const { user, isLoading: isAuthLoading, lastVisitedRealm } = useAuth();
  const gameVersion = useGameVersion();

  const { data: realm, isLoading: isRealmLoading } = useUserRealm(
    user?.id ? String(user.id) : null,
    {
      enabled: !!user,
    },
  );

  if (isAuthLoading || (!!user && isRealmLoading)) {
    return (
      <Center>
        <Loader size="xl" />
      </Center>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const currentExtension = extensionsOf(gameVersion).includes(pathParts[1])
    ? pathParts[1]
    : homeExtensionOf(gameVersion);
  // Personnages liés et guildes d'invité de la version affichée (sans
  // version : Retail).
  const linkedCharacters = charactersOfVersion(user.linkedCharacters, gameVersion);
  const guestRealms = charactersOfVersion(user.guestRealms, gameVersion);

  if (lastVisitedRealm && gameVersionOfExtension(lastVisitedRealm.extension) === gameVersion) {
    return (
      <Navigate
        to={`/${lastVisitedRealm.guildName}/${lastVisitedRealm.extension}/my-activity`}
        replace
      />
    );
  }

  if (realm) {
    // Sans personnage lié dans cette version : synchronisation Battle.net,
    // si la version la propose.
    if (linkedCharacters.length === 0 && hasFeature(gameVersion, 'blizzardCharacterSync')) {
      return <Navigate to="/sync" replace />;
    }

    return <Navigate to={`/${realm.guildName}/${currentExtension}/my-activity`} replace />;
  }

  if (linkedCharacters.length > 0) {
    const firstChar = linkedCharacters.find((c) => c.guildName);
    if (firstChar) {
      return <Navigate to={`/${firstChar.guildName}/${currentExtension}/my-activity`} replace />;
    }
  }

  if (guestRealms.length > 0) {
    const firstGuest = guestRealms[0];
    return <Navigate to={`/${firstGuest.guildName}/${currentExtension}/my-activity`} replace />;
  }

  const canSync = hasFeature(gameVersion, 'blizzardCharacterSync');
  const canClaimWithInvite = hasFeature(gameVersion, 'inviteCharacterClaim');
  const cardCount = 2 + Number(canSync) + Number(canClaimWithInvite);

  return (
    <Container size="md" py={50}>
      <Stack gap="xl" align="center">
        <Stack align="center" gap="xs">
          <Title order={1}>{t('welcome.title')}</Title>
          <Text size="lg" c="dimmed">
            {t('welcome.subtitle', { version: getGameVersion(gameVersion).label })}
          </Text>
          <GameVersionSelector size="md" />
        </Stack>

        <SimpleGrid cols={{ base: 1, sm: 2, md: cardCount }} spacing="lg" w="100%">
          {canClaimWithInvite && (
            <Card shadow="sm" padding="xl" radius="md" withBorder>
              <Stack align="center" gap="md">
                <ThemeIcon size={60} radius="md" variant="light" color="blue">
                  <IconUserCheck size={32} />
                </ThemeIcon>
                <Title order={3}>{t('welcome.claim.title')}</Title>
                <Text ta="center" c="dimmed" size="sm" h={50}>
                  {t('welcome.claim.description')}
                </Text>
                <Button
                  fullWidth
                  component={Link}
                  to="/claim-character"
                  variant="default"
                  size="md"
                >
                  {t('welcome.claim.action')}
                </Button>
              </Stack>
            </Card>
          )}
          {canSync && (
            <Card shadow="sm" padding="xl" radius="md" withBorder>
              <Stack align="center" gap="md">
                <ThemeIcon size={60} radius="md" variant="light" color="blue">
                  <IconUsers size={32} />
                </ThemeIcon>
                <Title order={3}>{t('welcome.join.title')}</Title>
                <Text ta="center" c="dimmed" size="sm" h={50}>
                  {t('welcome.join.description')}
                </Text>
                <Button fullWidth component={Link} to="/sync" variant="default" size="md">
                  {t('welcome.join.action')}
                </Button>
              </Stack>
            </Card>
          )}

          <Card shadow="sm" padding="xl" radius="md" withBorder>
            <Stack align="center" gap="md">
              <ThemeIcon size={60} radius="md" variant="light" color="grape">
                <IconSquarePlus size={32} />
              </ThemeIcon>
              <Title order={3}>{t('welcome.create.title')}</Title>
              <Text ta="center" c="dimmed" size="sm" h={50}>
                {t(
                  isRealmless(gameVersion)
                    ? 'welcome.create.description_ruleset'
                    : 'welcome.create.description',
                )}
              </Text>
              <Button
                fullWidth
                component={Link}
                to="/create-realm"
                variant="filled"
                color="grape"
                size="md"
              >
                {t('welcome.create.action')}
              </Button>
            </Stack>
          </Card>

          <Card shadow="sm" padding="xl" radius="md" withBorder>
            <Stack align="center" gap="md">
              <ThemeIcon size={60} radius="md" variant="light" color="teal">
                <IconShield size={32} />
              </ThemeIcon>
              <Title order={3}>{t('welcome.guest.title')}</Title>
              <Text ta="center" c="dimmed" size="sm" h={50}>
                {t('welcome.guest.description')}
              </Text>
              <Button
                fullWidth
                component={Link}
                to="/join-guest"
                variant="light"
                color="teal"
                size="md"
              >
                {t('welcome.guest.action')}
              </Button>
            </Stack>
          </Card>
        </SimpleGrid>
      </Stack>
    </Container>
  );
};

export default RealmRedirect;
