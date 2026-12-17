/**
 * Verrou des wishlists par les officiers (SIMS-149).
 *
 * Le serveur refuse toute modification d'une wishlist verrouillée
 * (`403 wishlist_locked`), sauf aux rôles qui ont `edit_locked_wishlist`.
 * Ces fonctions ne servent qu'à l'affichage.
 */

/** `unlocked` : rien à signaler ; `locked` : lecture seule ; `bypass` : officier. */
export type WishlistLockState = 'unlocked' | 'locked' | 'bypass';

export function wishlistLockState(
  wishlistLocked: boolean | undefined,
  canEditLocked: boolean,
): WishlistLockState {
  if (!wishlistLocked) return 'unlocked';
  return canEditLocked ? 'bypass' : 'locked';
}

interface ApiErrorBody {
  error?: string;
}

/**
 * Refus du serveur parce que les wishlists viennent d'être verrouillées. Lit
 * le corps d'erreur rejeté par l'intercepteur d'apiClient, ou l'erreur Axios brute.
 */
export function isWishlistLockedError(error: unknown): boolean {
  const raw = error as (ApiErrorBody & { response?: { data?: ApiErrorBody } }) | null;
  const body: ApiErrorBody = raw?.response?.data ?? raw ?? {};
  return body.error === 'wishlist_locked';
}
