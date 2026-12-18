const repository = require('../wishlist.repository');

interface RosterWish {
  itemId: number | null;
  character: { id: number };
}

interface ReceivedItem {
  itemId: number;
  assignedTo: number | null;
}

interface TokenReward {
  tokenItemId: number;
  rewardItemId: number;
}

/**
 * Marque chaque vœu `received` quand le personnage a déjà reçu l'objet :
 * attribué dans une sortie ou importé de RCLootCouncil. Un jeton de set reçu
 * vaut pour les pièces qu'il donne (SIMS-161) : le joueur l'échange contre la
 * pièce de sa wishlist, l'addon ne connaît que le jeton.
 */
export function markReceivedWishes<T extends RosterWish>(
  wishes: T[],
  received: ReceivedItem[],
  tokenRewards: TokenReward[] = [],
): Array<T & { received: boolean }> {
  const rewardsByToken = new Map<number, number[]>();
  for (const { tokenItemId, rewardItemId } of tokenRewards) {
    rewardsByToken.set(tokenItemId, [...(rewardsByToken.get(tokenItemId) ?? []), rewardItemId]);
  }
  const keys = new Set<string>();
  for (const r of received) {
    if (r.assignedTo == null) continue;
    keys.add(`${r.assignedTo}:${r.itemId}`);
    for (const reward of rewardsByToken.get(r.itemId) ?? []) keys.add(`${r.assignedTo}:${reward}`);
  }
  return wishes.map((wish) => ({
    ...wish,
    received: wish.itemId != null && keys.has(`${wish.character.id}:${wish.itemId}`),
  }));
}

/**
 * Vœux du roster (spé affichée de chaque personnage), avec pour chacun
 * l'indication « déjà reçu » tirée des butins attribués (SIMS-035) et importés
 * (SIMS-161).
 */
export async function getRosterWishlists(realmId: number) {
  const [wishes, received] = await Promise.all([
    repository.getRosterWishlists(realmId),
    repository.getRosterReceivedItems(realmId),
  ]);
  const receivedIds = [...new Set((received as ReceivedItem[]).map((r) => r.itemId))];
  const tokenRewards = await repository.getTokenRewardsOf(receivedIds);
  return markReceivedWishes(wishes, received, tokenRewards);
}
