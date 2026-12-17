import { ForbiddenError, ValidationError } from '../../shared/errors/AppError';

/**
 * Wishlist d'un personnage qui n'est pas à l'appelant (SIMS-154).
 */
export class WishlistNotOwnedError extends ForbiddenError {
  constructor() {
    super("Only the character's owner or an officer can change this wishlist", {
      code: 'wishlist_not_owned',
    });
    this.name = 'WishlistNotOwnedError';
  }
}

/**
 * Wishlists verrouillées par les officiers (SIMS-149). Le code
 * `wishlist_locked` permet au client d'afficher son propre libellé.
 */
export class WishlistLockedError extends ForbiddenError {
  constructor() {
    super('Wishlists are locked by the officers', { code: 'wishlist_locked' });
    this.name = 'WishlistLockedError';
  }
}

/** Emplacement inconnu (hors `VALID_SLOTS`). */
export class InvalidWishlistSlotError extends ValidationError {
  constructor(slot: string) {
    super(`Invalid slot: ${slot}`, [], { code: 'invalid_slot' });
    this.name = 'InvalidWishlistSlotError';
  }
}

/** Spécialisation qui n'appartient pas à la classe du personnage. */
export class WishlistSpecializationMismatchError extends ValidationError {
  constructor(specializationId: number) {
    super(`Specialization ${specializationId} does not match character class`, [], {
      code: 'invalid_specialization',
    });
    this.name = 'WishlistSpecializationMismatchError';
  }
}
