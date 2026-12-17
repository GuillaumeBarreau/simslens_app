import type { TFunction } from 'i18next';

/**
 * apiClient rejette avec le corps de la réponse (`{ error, message }`), pas avec
 * l'erreur axios : lire `response.data.message` donnait toujours le message
 * générique et masquait la vraie raison (SIMS-152). Une erreur sans réponse
 * (réseau) reste une erreur axios.
 */
interface ApiErrorBody {
  error?: unknown;
  message?: unknown;
  isAxiosError?: boolean;
}

/** Codes d'erreur des personnages qui ont un message traduit. */
const KNOWN_CODES = ['conflict', 'invalid_specialization', 'invalid_class', 'officer_only_field'];

/**
 * Message à afficher pour une erreur d'ajout ou de modification d'un personnage :
 * traduit pour un code connu, sinon celui du serveur, sinon `fallback`.
 */
export function rosterErrorMessage(
  t: TFunction<'roster'>,
  error: unknown,
  fallback: string,
  name?: string,
): string {
  if (!error || typeof error !== 'object') return fallback;
  const body = error as ApiErrorBody;
  if (body.isAxiosError) return fallback;

  const code = typeof body.error === 'string' ? body.error : undefined;
  if (code && KNOWN_CODES.includes(code)) {
    return t(`drawer.errors.${code}` as 'drawer.errors.conflict', { name: name ?? '' });
  }
  return typeof body.message === 'string' && body.message ? body.message : fallback;
}
