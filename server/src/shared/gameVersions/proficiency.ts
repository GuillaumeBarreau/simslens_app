/**
 * Une classe peut-elle porter un objet ? Règle commune à toutes les versions,
 * appliquée aux données de la classe dans le registre (armor, weapons,
 * dualWield). Le catalogue du butin applique la même règle côté front
 * (app/src/config/gameVersions/proficiency.ts), sur les mêmes données.
 */

import type { GameVersionClass } from './types';

export interface EquippableItem {
  itemClass?: number | null;
  itemSubClass?: number | null;
  inventoryType?: number | null;
  /** Restriction de classe de l'objet : JSON d'ids de classe (ex. "[8,11]"). */
  allowableClasses?: string | null;
}

const WEAPON = 2;
const ARMOR = 4;
/** Cou, doigt, bijou, dos : portables par toutes les classes. */
const ACCESSORY_INVENTORY_TYPES = new Set([2, 11, 12, 16]);
/** Une main (13) et main gauche (22) : armes tenues en main gauche. */
const OFF_HAND_WEAPON_INVENTORY_TYPES = new Set([13, 22]);

export function canClassEquip(
  playableClass: GameVersionClass,
  item: EquippableItem,
  slot?: string,
): boolean {
  if (item.inventoryType != null && ACCESSORY_INVENTORY_TYPES.has(item.inventoryType)) return true;
  const subClass = item.itemSubClass;
  if (item.itemClass === WEAPON && subClass != null && !playableClass.weapons.includes(subClass)) {
    return false;
  }
  if (item.itemClass === ARMOR && subClass != null && !playableClass.armor.includes(subClass)) {
    return false;
  }
  if (
    slot === 'off_hand' &&
    item.itemClass === WEAPON &&
    item.inventoryType != null &&
    OFF_HAND_WEAPON_INVENTORY_TYPES.has(item.inventoryType) &&
    !playableClass.dualWield
  ) {
    return false;
  }
  return true;
}

/** Restriction de classe propre à l'objet ; sans liste (ou illisible), toutes les classes. */
export function isAllowedForClass(item: EquippableItem, classId: number): boolean {
  if (!item.allowableClasses) return true;
  try {
    const allowed: unknown = JSON.parse(item.allowableClasses);
    return !Array.isArray(allowed) || allowed.length === 0 || allowed.includes(classId);
  } catch {
    return true;
  }
}

/** La classe peut-elle utiliser l'objet : restriction de l'objet et maîtrises de la classe. */
export function canClassUse(
  playableClass: GameVersionClass,
  item: EquippableItem,
  slot?: string,
): boolean {
  return isAllowedForClass(item, playableClass.id) && canClassEquip(playableClass, item, slot);
}
