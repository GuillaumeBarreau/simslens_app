const repository = require('../wishlist.repository');

interface RosterWish {
  itemId: number | null;
  character: { id: number };
}

interface ReceivedItem {
  itemId: number;
  assignedTo: number | null;
}

/**
 * Marque chaque vœu `received` quand ce même objet a déjà été attribué au
 * personnage dans une sortie de la guilde. Seul l'objet exact compte : un
 * jeton attribué ne marque pas la pièce qu'il donne.
 */
export function markReceivedWishes<T extends RosterWish>(
  wishes: T[],
  received: ReceivedItem[],
): Array<T & { received: boolean }> {
  const keys = new Set(received.map((r) => `${r.assignedTo}:${r.itemId}`));
  return wishes.map((wish) => ({
    ...wish,
    received: wish.itemId != null && keys.has(`${wish.character.id}:${wish.itemId}`),
  }));
}

/**
 * Vœux du roster (spé affichée de chaque personnage), avec pour chacun
 * l'indication « déjà reçu » tirée des butins attribués (SIMS-035).
 */
export async function getRosterWishlists(realmId: number) {
  const [wishes, received] = await Promise.all([
    repository.getRosterWishlists(realmId),
    repository.getRosterReceivedItems(realmId),
  ]);
  return markReceivedWishes(wishes, received);
}
