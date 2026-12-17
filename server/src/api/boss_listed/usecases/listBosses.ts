/**
 * Aplatit la relation `loots` en une liste d'objets butin : le client
 * n'a pas besoin de la table de liaison. Un butin cité par une seule source
 * (`boss_drop.confirmed` à false, SIMS-141) porte `unconfirmed: true`.
 */

import bossRepository from '../boss_listed.repository';
import type { BossWithLoot } from '../boss_listed.types';

export async function listBosses(extension?: string, season?: string): Promise<BossWithLoot[]> {
  const bosses = await bossRepository.listBosses(extension, season);

  return bosses.map(({ loots, ...boss }) => ({
    ...boss,
    loot:
      loots?.map((drop) =>
        drop.confirmed === false ? { ...drop.item, unconfirmed: true } : drop.item,
      ) ?? [],
  })) as BossWithLoot[];
}
