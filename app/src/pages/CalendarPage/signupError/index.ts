import type { TFunction } from 'i18next';

interface ApiErrorBody {
  error?: string;
  message?: string;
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
  return body.message || String(error);
}
