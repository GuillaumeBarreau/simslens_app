import { Button, Center, Image, Stack, Text, Title } from '@mantine/core';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

interface NoGuildAlertProps {
  /** Guilde que l'utilisateur a déjà dans cette version du jeu, s'il en a une. */
  guildName?: string | null;
  onRefresh?: () => void;
}

/**
 * Aucun personnage du compte ne correspond à une guilde enregistrée.
 *
 * Sans guilde, on propose d'en créer une. Avec une guilde (son créateur n'y a
 * encore aucun personnage, souvent parce que le nom saisi diffère de celui en
 * jeu), on ne propose pas d'en créer une seconde : le serveur la refuserait.
 */
export const NoGuildAlert: React.FC<NoGuildAlertProps> = ({ guildName, onRefresh }) => {
  const navigate = useNavigate();
  const { t } = useTranslation('sync');

  return (
    <Center py="xl" mt="xl">
      <Stack align="center" gap="xl">
        <Image src="/src/404-character.png" h={280} w="auto" fit="contain" alt="" />
        <Title order={3}>
          {guildName
            ? t('alert.no_character_in_guild_title', { guild: guildName })
            : t('alert.no_guild_title')}
        </Title>
        <Text c="dimmed" maw={500} ta="center">
          {guildName
            ? t('alert.no_character_in_guild_message_1', { guild: guildName })
            : t('alert.no_guild_message_1')}
          <br />
          {guildName ? t('alert.no_character_in_guild_message_2') : t('alert.no_guild_message_2')}
        </Text>
        {guildName ? (
          <Button
            size="md"
            variant="light"
            color="brand.5"
            leftSection={<IconRefresh size={18} />}
            onClick={onRefresh}
          >
            {t('page.refresh')}
          </Button>
        ) : (
          <Button
            size="md"
            variant="gradient"
            gradient={{ from: 'brand.5', to: 'brand.6' }}
            rightSection={<IconArrowRight size={18} />}
            onClick={() => navigate('/create-realm')}
            color="brand.5"
          >
            {t('alert.create_realm_btn')}
          </Button>
        )}
      </Stack>
    </Center>
  );
};
