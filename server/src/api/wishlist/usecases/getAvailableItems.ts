import createError from 'http-errors';

import {
  classOf,
  gameVersionOfExtension,
  getGameVersion,
  wishlistSlotsOf,
} from '../../../shared/gameVersions';
import { canClassUse } from '../../../shared/gameVersions/proficiency';
import wishlistRepo from '../wishlist.repository';
import type { Item, ItemSource } from '../wishlist.types';

/**
 * Objets d'un emplacement dans une portée (extension, saison). La version du
 * jeu se déduit de l'extension. Une version qui déclare ses emplacements
 * (slotInventoryTypes) filtre par les maîtrises de ses classes ; Retail garde
 * ses règles historiques par classe et par spé.
 *
 * `source` (SIMS-118) : catégorie d'objets demandée, pour les versions dont la
 * wishlist dépasse le butin de raid. Sans valeur : le butin de raid. Retail
 * l'ignore.
 */
export async function getAvailableItems(
  slot: string,
  extension: string,
  season: string,
  classId: number | null = null,
  specName: string | null = null,
  source: ItemSource = 'raid',
): Promise<Item[]> {
  const gameVersion = gameVersionOfExtension(extension);
  if (!wishlistSlotsOf(gameVersion).includes(slot)) {
    throw createError(400, `Invalid slot: ${slot}`);
  }

  const slotInventoryTypes = getGameVersion(gameVersion).slotInventoryTypes;
  if (slotInventoryTypes) {
    const playableClass = classOf(gameVersion, classId);
    // Une classe absente de la version (ex. chevalier de la mort en Forever) ne porte rien.
    if (classId && !playableClass) return [];
    const items: Item[] = await wishlistRepo.getVersionItemsForSlot({
      gameVersion,
      slot,
      inventoryTypes: slotInventoryTypes[slot] ?? [],
      extension,
      season,
      className: playableClass?.key ?? null,
      source,
    });
    return playableClass ? items.filter((item) => canClassUse(playableClass, item, slot)) : items;
  }

  return wishlistRepo.getAvailableItemsForSlot(slot, extension, season, classId, specName);
}
