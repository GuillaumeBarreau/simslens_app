/**
 * Catalogue du butin : raids → boss → objets, avec filtres et recherche.
 *
 * Fonctions pures, partagées par Retail et WoW Forever : la page lit les raids
 * (`/raids`) et les boss avec leur butin (`/bosses`) de l'extension et de la
 * saison de l'URL ; aucun identifiant n'est interprété hors de sa version.
 */

import type { GameVersionClass } from 'config/gameVersions';
import { canClassUse } from 'config/gameVersions/proficiency';

export interface CatalogLootItem {
  id: number;
  name: string;
  icon: string;
  quality: number;
  itemLevel?: number | null;
  gameVersion?: string | null;
  blizzardId?: number | null;
  inventoryType?: number | null;
  itemClass?: number | null;
  itemSubClass?: number | null;
  /** JSON d'ids de classe Blizzard (« [3,8,11] ») ; null : toutes les classes. */
  allowableClasses?: string | null;
  /** Une seule source attribue l'objet à ce boss : en attente de confirmation. */
  unconfirmed?: boolean;
}

export interface CatalogBoss {
  id: number;
  name: string;
  raidId?: number | null;
  raidName?: string | null;
  order?: number | null;
  loot?: CatalogLootItem[];
}

export interface CatalogRaid {
  id: number;
  name: string;
  status?: string | null;
  maxPlayers?: number | null;
  sortOrder?: number | null;
}

/** Une ligne du catalogue : un objet lâché par un boss d'un raid. */
export interface CatalogEntry {
  item: CatalogLootItem;
  slot: CatalogSlot;
  classIds: number[] | null;
  bossId: number;
  bossName: string;
  bossOrder: number;
  raidId: number | null;
  raidName: string;
}

/** Catégories d'emplacement du filtre. `other` : jetons, objets de quête, sacs. */
export const CATALOG_SLOTS = [
  'head',
  'neck',
  'shoulders',
  'back',
  'chest',
  'wrists',
  'hands',
  'waist',
  'legs',
  'feet',
  'finger',
  'trinket',
  'one_hand',
  'main_hand',
  'two_hand',
  'off_hand',
  'ranged',
  'other',
] as const;

export type CatalogSlot = (typeof CATALOG_SLOTS)[number];

/** InventoryType Blizzard → catégorie du catalogue. */
const INVENTORY_TYPE_SLOTS: Record<number, CatalogSlot> = {
  1: 'head',
  2: 'neck',
  3: 'shoulders',
  5: 'chest',
  6: 'waist',
  7: 'legs',
  8: 'feet',
  9: 'wrists',
  10: 'hands',
  11: 'finger',
  12: 'trinket',
  13: 'one_hand',
  14: 'off_hand',
  15: 'ranged',
  16: 'back',
  17: 'two_hand',
  20: 'chest',
  21: 'main_hand',
  22: 'off_hand',
  23: 'off_hand',
  25: 'ranged',
  26: 'ranged',
  28: 'ranged',
};

export function slotOfInventoryType(inventoryType: number | null | undefined): CatalogSlot {
  return (inventoryType != null && INVENTORY_TYPE_SLOTS[inventoryType]) || 'other';
}

/**
 * Classes autorisées d'un objet. null : aucune restriction (ou valeur
 * illisible, traitée comme absente plutôt que de cacher l'objet).
 */
export function parseAllowableClasses(value: string | null | undefined): number[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    const ids = parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    return ids.length > 0 ? ids : null;
  } catch {
    return null;
  }
}

/**
 * Aplatit raids et boss en lignes d'objets, dans l'ordre de progression :
 * raids par `sortOrder` (puis nom), boss par `order`, objets par nom.
 * Un boss dont le raid n'est pas dans la liste garde le nom de raid fourni par
 * l'API ; un objet présent deux fois chez le même boss n'apparaît qu'une fois.
 */
export function buildCatalog(raids: CatalogRaid[], bosses: CatalogBoss[]): CatalogEntry[] {
  const raidRank = new Map(
    [...raids]
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name))
      .map((raid, index) => [raid.id, index]),
  );
  const raidNames = new Map(raids.map((raid) => [raid.id, raid.name]));

  const entries: CatalogEntry[] = [];
  for (const boss of bosses) {
    const seen = new Set<number>();
    for (const item of boss.loot ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      entries.push({
        item,
        slot: slotOfInventoryType(item.inventoryType),
        classIds: parseAllowableClasses(item.allowableClasses),
        bossId: boss.id,
        bossName: boss.name,
        bossOrder: boss.order ?? 0,
        raidId: boss.raidId ?? null,
        raidName: (boss.raidId != null && raidNames.get(boss.raidId)) || boss.raidName || '',
      });
    }
  }

  const rankOf = (entry: CatalogEntry) =>
    entry.raidId != null ? (raidRank.get(entry.raidId) ?? raidRank.size) : raidRank.size;
  return entries.sort(
    (a, b) =>
      rankOf(a) - rankOf(b) ||
      a.raidName.localeCompare(b.raidName) ||
      a.bossOrder - b.bossOrder ||
      a.bossName.localeCompare(b.bossName) ||
      a.item.name.localeCompare(b.item.name),
  );
}

export interface CatalogFilters {
  raidId?: number | null;
  bossId?: number | null;
  slot?: CatalogSlot | null;
  /**
   * Classe de la version : garde les objets qu'elle peut utiliser (restriction
   * de classe de l'objet, maîtrises d'armes et d'armures, ambidextrie).
   */
  playableClass?: GameVersionClass | null;
  /** Recherche dans le nom de l'objet et celui du boss (casse et accents ignorés). */
  search?: string;
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function filterCatalog(entries: CatalogEntry[], filters: CatalogFilters): CatalogEntry[] {
  const query = normalize(filters.search ?? '');
  return entries.filter((entry) => {
    if (filters.raidId != null && entry.raidId !== filters.raidId) return false;
    if (filters.bossId != null && entry.bossId !== filters.bossId) return false;
    if (filters.slot && entry.slot !== filters.slot) return false;
    if (filters.playableClass && !canClassUse(filters.playableClass, entry.item, entry.slot)) {
      return false;
    }
    if (query) {
      const haystack = normalize(`${entry.item.name} ${entry.bossName}`);
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export interface CatalogBossGroup {
  bossId: number;
  bossName: string;
  raidName: string;
  entries: CatalogEntry[];
}

/** Regroupe des lignes déjà triées par boss, en gardant leur ordre. */
export function groupByBoss(entries: CatalogEntry[]): CatalogBossGroup[] {
  const groups: CatalogBossGroup[] = [];
  const byId = new Map<number, CatalogBossGroup>();
  for (const entry of entries) {
    let group = byId.get(entry.bossId);
    if (!group) {
      group = {
        bossId: entry.bossId,
        bossName: entry.bossName,
        raidName: entry.raidName,
        entries: [],
      };
      byId.set(entry.bossId, group);
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups;
}

/** Classes proposées par le filtre : celles de la version qui peuvent utiliser au moins un objet. */
export function classesInCatalog(
  entries: CatalogEntry[],
  classes: GameVersionClass[],
): GameVersionClass[] {
  return classes.filter((playableClass) =>
    entries.some((entry) => canClassUse(playableClass, entry.item, entry.slot)),
  );
}
