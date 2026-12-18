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

interface RewardToken {
  rewardItemId: number;
  tokenItemId: number;
  tokenName: string | null;
}

/**
 * Jeton de chaque pièce de set souhaitée (SIMS-167) : un seul jeton tombe pour
 * toutes ses pièces, le roster les compte et les filtre donc ensemble. `null`
 * pour un objet qu'aucun jeton ne donne ; le premier jeton (id croissant) si
 * plusieurs donnent la même pièce.
 */
export function attachRewardTokens<T extends RosterWish>(
  wishes: T[],
  rewardTokens: RewardToken[],
): Array<T & { tokenItemId: number | null; tokenName: string | null }> {
  const tokenByReward = new Map<number, RewardToken>();
  for (const link of rewardTokens) {
    if (!tokenByReward.has(link.rewardItemId)) tokenByReward.set(link.rewardItemId, link);
  }
  return wishes.map((wish) => {
    const token = wish.itemId == null ? undefined : tokenByReward.get(wish.itemId);
    return {
      ...wish,
      tokenItemId: token?.tokenItemId ?? null,
      tokenName: token?.tokenName ?? null,
    };
  });
}

/**
 * Vœux du roster (spé affichée de chaque personnage), avec pour chacun
 * l'indication « déjà reçu » tirée des butins attribués (SIMS-035) et importés
 * (SIMS-161), et le jeton qui donne la pièce (SIMS-167).
 */
export async function getRosterWishlists(realmId: number) {
  const [wishes, received] = await Promise.all([
    repository.getRosterWishlists(realmId),
    repository.getRosterReceivedItems(realmId),
  ]);
  const receivedIds = [...new Set((received as ReceivedItem[]).map((r) => r.itemId))];
  const wishedIds = [
    ...new Set(
      (wishes as RosterWish[]).map((w) => w.itemId).filter((id): id is number => id != null),
    ),
  ];
  const [tokenRewards, rewardTokens] = await Promise.all([
    repository.getTokenRewardsOf(receivedIds),
    repository.getRewardTokensOf(wishedIds),
  ]);
  return attachRewardTokens(markReceivedWishes(wishes, received, tokenRewards), rewardTokens);
}
