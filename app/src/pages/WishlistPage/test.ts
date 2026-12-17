import enWishlist from 'locales/en/wishlist.json';
import frWishlist from 'locales/fr/wishlist.json';

import { isWishlistLockedError, wishlistLockState } from './wishlistLock';

// Verrouillage des wishlists par les officiers (SIMS-149).

describe('wishlistLockState', () => {
  it('signals nothing while the wishlists are not locked', () => {
    expect(wishlistLockState(false, false)).toBe('unlocked');
    expect(wishlistLockState(undefined, false)).toBe('unlocked');
    expect(wishlistLockState(false, true)).toBe('unlocked');
  });

  it('makes the wishlist read-only for a player', () => {
    expect(wishlistLockState(true, false)).toBe('locked');
  });

  it('lets an officer edit, with a notice', () => {
    expect(wishlistLockState(true, true)).toBe('bypass');
  });
});

describe('isWishlistLockedError', () => {
  it('recognises the refusal of the server, raw or from the interceptor', () => {
    expect(isWishlistLockedError({ response: { data: { error: 'wishlist_locked' } } })).toBe(true);
    expect(isWishlistLockedError({ error: 'wishlist_locked' })).toBe(true);
  });

  it('ignores any other error', () => {
    expect(isWishlistLockedError({ response: { data: { error: 'forbidden' } } })).toBe(false);
    expect(isWishlistLockedError(new Error('Network Error'))).toBe(false);
    expect(isWishlistLockedError(null)).toBe(false);
  });
});

describe('textes du verrou', () => {
  it('ont les mêmes clés en français et en anglais', () => {
    expect(Object.keys(frWishlist.lock).sort()).toEqual(Object.keys(enWishlist.lock).sort());
  });
});
