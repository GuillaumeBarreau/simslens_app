import createError from 'http-errors';

import { resolveGameVersion } from '../../../shared/gameVersions';
import { logWishlistUpdate } from '../../activity_log/activity_log.utils';
import { assertOwnWishlist } from '../wishlist.access';
import { assertWishlistEditable, type WishlistAccess } from '../wishlist.lock';
import { isSlotOf } from '../wishlist.slots';

interface WishlistEntry {
  slot: string;
  itemId: number | null;
}

const wishlistRepo = require('../wishlist.repository');
const { prisma } = require('../../../data');

export async function updateWishlistItem(
  characterId: number,
  specializationId: number,
  slot: string,
  itemId: number | null,
  priority: number,
  userId: string,
  access: WishlistAccess = {},
): Promise<{ success: boolean }> {
  // Sa propre wishlist, sauf pour un officier (SIMS-154).
  await assertOwnWishlist(characterId, { userId, permissions: access.permissions });
  // Wishlists verrouillées par les officiers (SIMS-149).
  await assertWishlistEditable(access);

  // Emplacements et objets de la version du jeu du personnage uniquement :
  // un objet Forever ne peut pas entrer dans une wishlist Retail, ni l'inverse.
  const gameVersion = resolveGameVersion(await wishlistRepo.getCharacterGameVersion(characterId));
  if (!isSlotOf(gameVersion, slot)) {
    throw createError(400, `Invalid slot: ${slot}`);
  }

  if (itemId !== null && itemId !== undefined) {
    const itemVersion = await wishlistRepo.getItemGameVersion(itemId);
    if (itemVersion === null) {
      throw createError(404, `Item ${itemId} not found`);
    }
    if (itemVersion !== gameVersion) {
      throw createError(400, `Item ${itemId} belongs to ${itemVersion}, not ${gameVersion}`);
    }
  }

  const validSpec = await wishlistRepo.specBelongsToCharacter(characterId, specializationId);
  if (!validSpec) {
    throw createError(400, `Specialization ${specializationId} does not match character class`);
  }

  let oldItemId: number | null = null;
  let characterName = `character#${characterId}`;
  let realmId: number | null = null;

  try {
    const [currentWishlist, character] = await Promise.all([
      wishlistRepo.getCharacterWishlist(characterId, specializationId),
      prisma.characters.findUnique({
        where: { id: characterId },
        select: { name: true, realmId: true },
      }),
    ]);

    const currentSlot = currentWishlist.find((w: WishlistEntry) => w.slot === slot);
    oldItemId = currentSlot?.itemId ?? null;
    if (character) {
      characterName = character.name;
      realmId = character.realmId;
    }
  } catch (_e) {
    // Non-blocking: log fetch failure but don't break the update
  }

  if (itemId === null || itemId === undefined) {
    await wishlistRepo.removeWishlistItem(characterId, specializationId, slot);
  } else {
    await wishlistRepo.setWishlistItem(characterId, specializationId, slot, itemId, priority || 0);
  }

  // Changement de priorité seul (SIMS-205) : l'objet ne change pas, rien à
  // tracer dans l'historique des wishlists.
  if (oldItemId !== null && oldItemId === (itemId ?? null)) {
    return { success: true };
  }

  logWishlistUpdate({
    realmId,
    userId,
    characterName,
    slot,
    characterId,
    specializationId,
    oldItemId,
    newItemId: itemId ?? null,
  });

  return { success: true };
}
