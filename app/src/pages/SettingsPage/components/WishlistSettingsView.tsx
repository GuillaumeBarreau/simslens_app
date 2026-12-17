import { Alert, Skeleton, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconLock } from '@tabler/icons-react';
import { SettingsGroup, SettingsSwitchRow } from 'components/design-system/organisms/SettingsGroup';
import { useAuth } from 'contexts';
import { useRealm, useUpdateRealmSettings } from 'hooks/queries';
import { useTranslation } from 'react-i18next';

/**
 * Verrouillage des wishlists de la guilde par les officiers (SIMS-149). Le
 * serveur refuse ensuite toute modification aux rôles sans
 * `edit_locked_wishlist`.
 */
export function WishlistSettingsView() {
  const { t } = useTranslation('wishlist');
  const { user, selectedCharacterId } = useAuth();
  const realmId =
    user?.linkedCharacters?.find((c) => c.id === selectedCharacterId)?.realmId ?? null;

  const { data: realm, isLoading, isError } = useRealm(realmId);
  const updateSettings = useUpdateRealmSettings();

  const handleChange = async (locked: boolean) => {
    if (!realmId) return;
    try {
      await updateSettings.mutateAsync({ realmId, settings: { wishlistLocked: locked } });
      notifications.show({
        message: locked ? t('lock.saved_locked') : t('lock.saved_unlocked'),
        color: 'green',
      });
    } catch {
      notifications.show({ message: t('lock.save_error'), color: 'red' });
    }
  };

  if (isLoading) return <Skeleton height={96} maw={800} radius="md" />;

  if (isError || !realm) {
    return (
      <Alert color="red" variant="light" maw={800}>
        {t('lock.load_error')}
      </Alert>
    );
  }

  return (
    <Stack gap="lg" maw={800}>
      <SettingsGroup title={t('lock.settings_group')} icon={<IconLock size={18} stroke={1.5} />}>
        <SettingsSwitchRow
          icon={<IconLock size={20} stroke={1.5} />}
          title={t('lock.settings_label')}
          description={t('lock.settings_description')}
          checked={!!realm.wishlistLocked}
          onChange={handleChange}
          disabled={updateSettings.isPending}
        />
      </SettingsGroup>
    </Stack>
  );
}
