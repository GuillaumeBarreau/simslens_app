import {
  Alert,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconLock, IconRestore } from '@tabler/icons-react';
import { SettingsGroup, SettingsSwitchRow } from 'components/design-system/organisms/SettingsGroup';
import { isFeatureEnabled } from 'config/featureFlags';
import { useAuth } from 'contexts';
import {
  useRealmRolePermissions,
  useResetRolePermissions,
  useUpdateRolePermissions,
} from 'hooks/queries';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CONFIGURABLE_ROLES, type ConfigurableRole } from 'types/realmPermissions';

import { isPermissionGranted, PERMISSION_GROUPS } from '../permissionsPresentation';

/**
 * Droits des rôles de la guilde (SIMS-150), lus sur le serveur. Modifiables
 * quand le drapeau `realm-permissions` est ouvert ; sinon en lecture seule.
 * La gestion du royaume (permissions verrouillées) ne se règle jamais ici.
 */
export function PermissionsSettingsView() {
  const { t } = useTranslation('permissionsSettings');
  const editable = isFeatureEnabled('realm-permissions');
  const [selectedRole, setSelectedRole] = useState<ConfigurableRole>('member');

  const { user, selectedCharacterId } = useAuth();
  const realmId =
    user?.linkedCharacters?.find((c) => c.id === selectedCharacterId)?.realmId ?? null;

  const { data, isLoading, isError } = useRealmRolePermissions(realmId);
  const updateRole = useUpdateRolePermissions();
  const resetRole = useResetRolePermissions();
  const saving = updateRole.isPending || resetRole.isPending;

  const entry = data?.roles.find((r) => r.role === selectedRole);
  const locked = new Set(data?.lockedPermissions ?? []);
  const customized = new Set(entry?.customized ?? []);

  const handleToggle = async (permission: string, granted: boolean) => {
    if (!realmId) return;
    try {
      await updateRole.mutateAsync({
        realmId,
        role: selectedRole,
        permissions: { [permission]: granted },
      });
      notifications.show({ message: t('notifications.saved'), color: 'green' });
    } catch {
      notifications.show({ message: t('notifications.save_error'), color: 'red' });
    }
  };

  const handleReset = async () => {
    if (!realmId) return;
    try {
      await resetRole.mutateAsync({ realmId, role: selectedRole });
      notifications.show({ message: t('notifications.reset'), color: 'green' });
    } catch {
      notifications.show({ message: t('notifications.save_error'), color: 'red' });
    }
  };

  return (
    <Stack gap="lg" maw={800}>
      <Alert color="brand.5" variant="light">
        <Text size="sm">{editable ? t('description_editable') : t('description')}</Text>
      </Alert>

      <Group justify="space-between" gap="sm">
        <SegmentedControl
          value={selectedRole}
          onChange={(value) => setSelectedRole(value as ConfigurableRole)}
          aria-label={t('roles.label')}
          data={CONFIGURABLE_ROLES.map((role) => ({ label: t(`roles.${role}`), value: role }))}
          color="brand.5"
          size="sm"
          w={{ base: '100%', xs: 'auto' }}
        />
        {editable ? (
          entry &&
          entry.customized.length > 0 && (
            <Button
              variant="default"
              size="xs"
              leftSection={<IconRestore size={14} />}
              onClick={handleReset}
              loading={resetRole.isPending}
              disabled={saving}
            >
              {t('reset')}
            </Button>
          )
        ) : (
          <Badge variant="default" color="gray" leftSection={<IconLock size={12} />}>
            {t('read_only')}
          </Badge>
        )}
      </Group>

      {isLoading && <Skeleton height={320} radius="md" />}

      {(isError || (!isLoading && !entry)) && (
        <Alert color="red" variant="light">
          {t('notifications.load_error')}
        </Alert>
      )}

      {entry &&
        PERMISSION_GROUPS.map((group) => (
          <SettingsGroup
            key={group.key}
            title={t(`categories.${group.key}`)}
            icon={<group.icon size={18} stroke={1.5} />}
          >
            {group.permissions.map(({ permission, icon: PermissionIcon }) => {
              const isLocked = locked.has(permission);
              const canChange = editable && !isLocked;
              return (
                <SettingsSwitchRow
                  key={permission}
                  icon={<PermissionIcon size={20} stroke={1.5} />}
                  title={
                    <Group gap={6} component="span">
                      {t(`permissions.${permission}`)}
                      {customized.has(permission) && (
                        <Tooltip label={t('customized_hint')}>
                          <Badge size="xs" variant="light" color="yellow" component="span">
                            {t('customized')}
                          </Badge>
                        </Tooltip>
                      )}
                      {isLocked && (
                        <Tooltip label={t('locked_hint')}>
                          <Badge
                            size="xs"
                            variant="default"
                            component="span"
                            leftSection={<IconLock size={10} />}
                          >
                            {t('locked')}
                          </Badge>
                        </Tooltip>
                      )}
                    </Group>
                  }
                  description={t(`permission_descriptions.${permission}`)}
                  checked={isPermissionGranted(entry.permissions, permission)}
                  onChange={canChange ? (granted) => handleToggle(permission, granted) : undefined}
                  disabled={canChange && saving}
                />
              );
            })}
          </SettingsGroup>
        ))}
    </Stack>
  );
}
