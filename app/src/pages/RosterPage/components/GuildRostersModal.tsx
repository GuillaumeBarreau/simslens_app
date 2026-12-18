import { ActionIcon, Badge, Button, Group, Modal, Stack, TextInput, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@tabler/icons-react';
import { Text } from 'components/design-system/atoms';
import {
  useCreateGuildRoster,
  useDeleteGuildRoster,
  useRenameGuildRoster,
  useReorderGuildRosters,
} from 'hooks/queries';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GuildRoster } from 'types/guildRoster.types';

import { guildRosterErrorCode, moveRoster, suggestRosterName } from '../guildRosters';

/** Même plafond que le serveur (guild_roster.validation.ts). */
const MAX_NAME_LENGTH = 60;

interface GuildRostersModalProps {
  opened: boolean;
  onClose: () => void;
  realmId: number;
  rosters: GuildRoster[];
}

/**
 * Rosters de la guilde (SIMS-159) : créer, renommer, ordonner, supprimer.
 * L'assignation des personnages se fait dans la colonne « Roster » du tableau.
 */
export function GuildRostersModal({ opened, onClose, realmId, rosters }: GuildRostersModalProps) {
  const { t } = useTranslation('roster');
  const createRoster = useCreateGuildRoster();
  const reorderRosters = useReorderGuildRosters();
  const deleteRoster = useDeleteGuildRoster();
  const [newName, setNewName] = useState('');

  const notifyError = (error: unknown) => {
    const code = guildRosterErrorCode(error);
    notifications.show({
      title: t('notifications.error_title'),
      message: t(code ? `guild_rosters.errors.${code}` : 'guild_rosters.errors.generic'),
      color: 'red',
    });
  };

  const create = () => {
    const name = newName.trim() || suggestRosterName(rosters);
    createRoster.mutate(
      { realmId, name },
      {
        onSuccess: () => {
          setNewName('');
          notifications.show({ message: t('guild_rosters.created', { name }), color: 'green' });
        },
        onError: notifyError,
      },
    );
  };

  const move = (id: number, offset: -1 | 1) => {
    const rosterIds = moveRoster(
      rosters.map((roster) => roster.id),
      id,
      offset,
    );
    reorderRosters.mutate({ realmId, rosterIds }, { onError: notifyError });
  };

  const remove = (roster: GuildRoster) => {
    if (!window.confirm(t('guild_rosters.confirm_delete', { name: roster.name }))) return;
    deleteRoster.mutate(
      { id: roster.id, realmId },
      {
        onSuccess: () =>
          notifications.show({
            message: t('guild_rosters.deleted', { name: roster.name }),
            color: 'blue',
          }),
        onError: notifyError,
      },
    );
  };

  return (
    <Modal opened={opened} onClose={onClose} title={t('guild_rosters.modal_title')} size="lg">
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('guild_rosters.modal_intro')}
        </Text>

        {rosters.length === 0 ? (
          <Text size="sm">{t('guild_rosters.empty')}</Text>
        ) : (
          <Stack gap="xs">
            {rosters.map((roster, index) => (
              <Group key={roster.id} gap="xs" wrap="nowrap">
                <RosterNameInput realmId={realmId} roster={roster} onError={notifyError} />
                <Badge variant="default" radius="sm" style={{ flexShrink: 0 }}>
                  {t('guild_rosters.characters', { count: roster.characterCount })}
                </Badge>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  aria-label={t('guild_rosters.move_up', { name: roster.name })}
                  disabled={index === 0 || reorderRosters.isPending}
                  onClick={() => move(roster.id, -1)}
                >
                  <IconArrowUp size={16} />
                </ActionIcon>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  aria-label={t('guild_rosters.move_down', { name: roster.name })}
                  disabled={index === rosters.length - 1 || reorderRosters.isPending}
                  onClick={() => move(roster.id, 1)}
                >
                  <IconArrowDown size={16} />
                </ActionIcon>
                <Tooltip label={t('guild_rosters.delete', { name: roster.name })} withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label={t('guild_rosters.delete', { name: roster.name })}
                    loading={deleteRoster.isPending && deleteRoster.variables?.id === roster.id}
                    onClick={() => remove(roster)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            ))}
          </Stack>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
        >
          <Group gap="xs" align="flex-end" wrap="nowrap">
            <TextInput
              style={{ flex: 1 }}
              label={t('guild_rosters.new_label')}
              placeholder={suggestRosterName(rosters)}
              maxLength={MAX_NAME_LENGTH}
              value={newName}
              onChange={(event) => setNewName(event.currentTarget.value)}
            />
            <Button
              type="submit"
              leftSection={<IconPlus size={16} />}
              loading={createRoster.isPending}
            >
              {t('guild_rosters.add')}
            </Button>
          </Group>
        </form>
      </Stack>
    </Modal>
  );
}

/** Nom d'un roster, enregistré en quittant le champ ou avec Entrée s'il a changé. */
function RosterNameInput({
  realmId,
  roster,
  onError,
}: {
  realmId: number;
  roster: GuildRoster;
  onError: (error: unknown) => void;
}) {
  const { t } = useTranslation('roster');
  const renameRoster = useRenameGuildRoster();
  const [draft, setDraft] = useState(roster.name);
  const [lastSaved, setLastSaved] = useState(roster.name);
  // Renommé ailleurs (autre officier, rechargement) : le champ suit le nom enregistré.
  if (roster.name !== lastSaved) {
    setLastSaved(roster.name);
    setDraft(roster.name);
  }

  const save = () => {
    const name = draft.trim();
    if (!name || name === roster.name) {
      setDraft(roster.name);
      return;
    }
    renameRoster.mutate(
      { id: roster.id, realmId, name },
      {
        onSuccess: () =>
          notifications.show({ message: t('guild_rosters.renamed'), color: 'green' }),
        onError: (error) => {
          setDraft(roster.name);
          onError(error);
        },
      },
    );
  };

  return (
    <TextInput
      style={{ flex: 1 }}
      aria-label={t('guild_rosters.name_label')}
      maxLength={MAX_NAME_LENGTH}
      value={draft}
      disabled={renameRoster.isPending}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}
