/**
 * Entrées de la liste des boss qui ne portent que du butin et ne sont pas des
 * rencontres : « Bind on Equip » (Retail) et « Trash » (butin des monstres d'un
 * raid WoW Forever). Elles restent dans le catalogue de butin et la wishlist,
 * pas dans les écrans qui listent les rencontres.
 *
 * Même liste côté serveur : server/src/api/boss_listed/lootOnlyBoss.js.
 */
const LOOT_ONLY_BOSS_NAMES = new Set(['Bind on Equip', 'Trash']);

export function isLootOnlyBoss(boss: { name: string }): boolean {
  return LOOT_ONLY_BOSS_NAMES.has(boss.name);
}
