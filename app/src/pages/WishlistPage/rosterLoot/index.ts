/**
 * Demande de butin du roster (SIMS-035) : pour chaque objet, les personnages
 * qui l'ont mis dans leur wishlist, et parmi eux ceux qui le cherchent encore.
 *
 * Fonctions pures. Les vœux viennent de `/roster/:region/:guild` (spé affichée
 * de chaque personnage, `received` quand l'objet lui a déjà été attribué) ; le
 * butin des boss vient du catalogue (`buildCatalog`).
 */

import {
  type CatalogEntry,
  type CatalogSlot,
  filterCatalog,
} from 'pages/LootCatalogPage/lootCatalog';

export interface RosterWish {
  slot: string;
  itemId: number;
  itemName?: string;
  icon?: string;
  ilvl?: number;
  quality?: number;
  /** Catégorie de l'objet (raid, craft, pvp, other), quand la version la renseigne. */
  source?: string | null;
  /** L'objet a déjà été attribué au personnage dans une sortie de la guilde. */
  received?: boolean;
  specializationId: number;
  character: {
    id: number;
    name: string;
    class: string;
    spec?: string | null;
    thumbnail?: string | null;
    region?: string | null;
    specializationId?: number | null;
  };
}

export interface ItemWisher {
  characterId: number;
  name: string;
  characterClass: string;
  received: boolean;
}

export interface ItemDemand {
  itemId: number;
  /** Un personnage n'apparaît qu'une fois, même s'il veut l'objet dans deux emplacements. */
  wishers: ItemWisher[];
  /** Personnages qui cherchent encore l'objet. */
  seeking: number;
  /** Personnages qui l'ont déjà reçu. */
  received: number;
}

/** Demande par objet. Les personnages qui cherchent encore passent avant ceux déjà servis. */
export function buildItemDemand(wishes: RosterWish[]): Map<number, ItemDemand> {
  const byItem = new Map<number, Map<number, ItemWisher>>();
  for (const wish of wishes) {
    if (wish.itemId == null) continue;
    const wishers = byItem.get(wish.itemId) ?? new Map<number, ItemWisher>();
    const known = wishers.get(wish.character.id);
    wishers.set(wish.character.id, {
      characterId: wish.character.id,
      name: wish.character.name,
      characterClass: wish.character.class,
      received: Boolean(known?.received || wish.received),
    });
    byItem.set(wish.itemId, wishers);
  }

  const demand = new Map<number, ItemDemand>();
  for (const [itemId, wishersById] of byItem) {
    const wishers = [...wishersById.values()].sort(
      (a, b) => Number(a.received) - Number(b.received) || a.name.localeCompare(b.name),
    );
    const received = wishers.filter((w) => w.received).length;
    demand.set(itemId, { itemId, wishers, received, seeking: wishers.length - received });
  }
  return demand;
}

export interface LootDemandRow {
  itemId: number;
  name: string;
  icon?: string | null;
  quality?: number | null;
  itemLevel?: number | null;
  /** null : objet hors catalogue, emplacement inconnu. */
  slot: CatalogSlot | null;
  demand: ItemDemand | null;
}

export interface LootDemandGroup {
  /** null : objets souhaités qu'aucun boss du catalogue ne donne. */
  bossId: number | null;
  /** Catégorie des objets d'un groupe sans boss (`null` : non renseignée). */
  source?: string | null;
  bossName: string;
  raidName: string;
  rows: LootDemandRow[];
  /** Total des personnages qui cherchent encore un objet du groupe. */
  seeking: number;
}

export interface LootDemandFilters {
  raidId?: number | null;
  bossId?: number | null;
  slot?: CatalogSlot | null;
  /** Nom d'objet, de boss ou de personnage (casse et accents ignorés). */
  search?: string;
  /** Ne garder que les objets qu'au moins un personnage cherche encore. */
  onlySeeking?: boolean;
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function matches(query: string, row: LootDemandRow, bossName: string): boolean {
  if (!query) return true;
  const names = (row.demand?.wishers ?? []).map((w) => w.name).join(' ');
  return normalize(`${row.name} ${bossName} ${names}`).includes(query);
}

/** Ordre des groupes sans boss ; une catégorie inconnue ou absente passe en dernier. */
const OFF_BOSS_SOURCES = ['raid', 'craft', 'pvp', 'other'];

/** Les objets les plus recherchés d'abord, puis par nom. */
function byDemand(a: LootDemandRow, b: LootDemandRow): number {
  return (
    (b.demand?.seeking ?? 0) - (a.demand?.seeking ?? 0) ||
    (b.demand?.wishers.length ?? 0) - (a.demand?.wishers.length ?? 0) ||
    a.name.localeCompare(b.name)
  );
}

/**
 * Tableau de butin du roster : les boss dans l'ordre du catalogue, leurs objets
 * triés par demande. Les objets souhaités absents du catalogue (autre source
 * que les boss) suivent, un groupe par catégorie (artisanat, JcJ, autres), tant
 * qu'aucun filtre de raid, de boss ou d'emplacement n'est posé.
 */
export function buildLootDemand(
  catalog: CatalogEntry[],
  wishes: RosterWish[],
  filters: LootDemandFilters = {},
): LootDemandGroup[] {
  const demand = buildItemDemand(wishes);
  const query = normalize(filters.search ?? '');
  const keep = (row: LootDemandRow, bossName: string) =>
    (!filters.onlySeeking || (row.demand?.seeking ?? 0) > 0) && matches(query, row, bossName);

  const groups: LootDemandGroup[] = [];
  const byBoss = new Map<number, LootDemandGroup>();
  const scoped = filterCatalog(catalog, {
    raidId: filters.raidId,
    bossId: filters.bossId,
    slot: filters.slot,
  });
  for (const entry of scoped) {
    const row: LootDemandRow = {
      itemId: entry.item.id,
      name: entry.item.name,
      icon: entry.item.icon,
      quality: entry.item.quality,
      itemLevel: entry.item.itemLevel,
      slot: entry.slot,
      demand: demand.get(entry.item.id) ?? null,
    };
    if (!keep(row, entry.bossName)) continue;
    let group = byBoss.get(entry.bossId);
    if (!group) {
      group = {
        bossId: entry.bossId,
        bossName: entry.bossName,
        raidName: entry.raidName,
        rows: [],
        seeking: 0,
      };
      byBoss.set(entry.bossId, group);
      groups.push(group);
    }
    group.rows.push(row);
  }

  if (filters.raidId == null && filters.bossId == null && !filters.slot) {
    const inCatalog = new Set(catalog.map((entry) => entry.item.id));
    const described = new Map<number, RosterWish>();
    for (const wish of wishes) {
      if (!inCatalog.has(wish.itemId) && !described.has(wish.itemId)) {
        described.set(wish.itemId, wish);
      }
    }
    const bySource = new Map<string | null, LootDemandRow[]>();
    for (const wish of described.values()) {
      const row: LootDemandRow = {
        itemId: wish.itemId,
        name: wish.itemName ?? `#${wish.itemId}`,
        icon: wish.icon,
        quality: wish.quality,
        itemLevel: wish.ilvl,
        slot: null,
        demand: demand.get(wish.itemId) ?? null,
      };
      if (!keep(row, '')) continue;
      const source = wish.source ?? null;
      bySource.set(source, [...(bySource.get(source) ?? []), row]);
    }
    const rank = (source: string | null) => {
      const index = OFF_BOSS_SOURCES.indexOf(source ?? '');
      return index === -1 ? OFF_BOSS_SOURCES.length : index;
    };
    for (const source of [...bySource.keys()].sort((a, b) => rank(a) - rank(b))) {
      groups.push({
        bossId: null,
        source,
        bossName: '',
        raidName: '',
        rows: bySource.get(source) ?? [],
        seeking: 0,
      });
    }
  }

  for (const group of groups) {
    group.rows.sort(byDemand);
    group.seeking = group.rows.reduce((sum, row) => sum + (row.demand?.seeking ?? 0), 0);
  }
  return groups;
}
