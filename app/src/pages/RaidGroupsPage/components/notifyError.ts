import { notifications } from '@mantine/notifications';
import type { TFunction } from 'i18next';

import { readApiError } from '../raidGroups';

/** Codes d'erreur de l'API des groupes de raid qui ont un message traduit. */
const KNOWN_CODES = [
  'already_in_group',
  'group_full',
  'name_taken',
  'week_closed',
  'event_outside_week',
  'week_not_empty',
  'nothing_to_copy',
  'raid_not_available',
  'not_found',
];

export function raidGroupErrorMessage(t: TFunction<'raidGroups'>, error: unknown): string {
  const { code, message, assignedGroupName } = readApiError(error);
  if (code === 'already_assigned') {
    return assignedGroupName
      ? t('errors.already_assigned', { group: assignedGroupName })
      : t('errors.already_assigned_unknown');
  }
  if (code && KNOWN_CODES.includes(code)) return t(`errors.${code}` as 'errors.not_found');
  return message;
}

export function notifyRaidGroupError(t: TFunction<'raidGroups'>, error: unknown) {
  notifications.show({
    title: t('notifications.error'),
    message: raidGroupErrorMessage(t, error),
    color: 'red',
  });
}
