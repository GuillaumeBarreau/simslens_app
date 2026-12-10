import { Button, Center, Loader, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { areGameVersionsRegistered, registerGameVersions } from 'config/gameVersions';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { gameVersionService } from 'services/gameVersion.service';

/**
 * Charge la configuration des versions du jeu (GET /1/game-versions) avant
 * d'afficher l'application : tous les écrans lisent ensuite ce registre.
 */
export function GameVersionsGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common');
  const { data, isError, refetch, isFetching } = useQuery({
    queryKey: ['game-versions'],
    queryFn: async () => {
      const versions = await gameVersionService.list();
      registerGameVersions(versions);
      return versions;
    },
    staleTime: Infinity,
    retry: 2,
  });

  if (data && areGameVersionsRegistered()) return <>{children}</>;

  if (isError) {
    return (
      <Center h="100vh">
        <Stack align="center" gap="sm">
          <Text>{t('game_version.load_error')}</Text>
          <Button onClick={() => refetch()} loading={isFetching}>
            {t('game_version.retry')}
          </Button>
        </Stack>
      </Center>
    );
  }

  return (
    <Center h="100vh">
      <Loader size="xl" />
    </Center>
  );
}
