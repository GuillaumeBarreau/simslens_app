import { getErrorStatus } from 'services/api.client';

/**
 * Message traduit des refus connus de la création de guilde, sinon null (le
 * message du serveur est alors affiché tel quel).
 */
export function knownCreateRealmError(error: unknown, t: (key: string) => string): string | null {
  const status = getErrorStatus(error);
  const message = (error as { message?: string } | null)?.message ?? '';

  // Guilde inconnue de Blizzard : le plus souvent une faute de frappe.
  if (status === 404) return t('notifications.guild_not_found');
  // Deux refus répondent 409 (guilde déjà enregistrée, déjà propriétaire) :
  // seul le texte du serveur les distingue.
  if (status === 409 && /already own/i.test(message)) return t('notifications.already_owner');
  return null;
}
