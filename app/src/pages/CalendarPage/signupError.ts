import type { TFunction } from 'i18next';

interface ApiErrorBody {
  error?: string;
  message?: string;
  errors?: Array<{ groupName?: string }>;
}

/**
 * Message à afficher quand une inscription est refusée. Lit le corps d'erreur
 * rejeté par l'intercepteur d'apiClient, ou l'erreur Axios brute.
 */
export function signupErrorMessage(t: TFunction<'calendar'>, error: unknown): string {
  const raw = error as (ApiErrorBody & { response?: { data?: ApiErrorBody } }) | null;
  const body: ApiErrorBody = raw?.response?.data ?? raw ?? {};

  if (body.message === 'signup_locked' || body.error === 'signup_locked') {
    return t('messages.signupLocked');
  }
  // Soirée réservée à un groupe de raid dont le joueur n'est pas membre.
  if (body.error === 'event_reserved') {
    const group = body.errors?.[0]?.groupName;
    return group ? t('messages.eventReserved', { group }) : t('messages.eventReservedUnknown');
  }
  return body.message || String(error);
}
