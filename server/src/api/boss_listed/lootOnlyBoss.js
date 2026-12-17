/**
 * Entrées de la table `bosses` qui ne portent que du butin et ne sont pas des
 * rencontres : « Bind on Equip » (Retail) et « Trash » (butin des monstres d'un
 * raid WoW Forever, SIMS-139). Elles figurent dans le catalogue de butin et la
 * wishlist, pas dans les écrans qui listent les rencontres (compositions).
 *
 * Même liste côté front : app/src/utils/lootOnlyBoss.
 */
const LOOT_ONLY_BOSS_NAMES = new Set(['Bind on Equip', 'Trash']);

/** @param {{ name: string }} boss */
function isLootOnlyBoss(boss) {
  return LOOT_ONLY_BOSS_NAMES.has(boss.name);
}

module.exports = { isLootOnlyBoss, LOOT_ONLY_BOSS_NAMES };
