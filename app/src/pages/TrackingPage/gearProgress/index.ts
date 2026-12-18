/**
 * Progression d'équipement du roster (SIMS-161) : pour chaque personnage, les
 * objets de sa wishlist déjà reçus — attribués dans l'application ou importés
 * de RCLootCouncil, un jeton valant pour sa pièce (calcul serveur) — ceux qu'il
 * attend encore, et ceux qu'il dispute à d'autres joueurs.
 */
import {
  type ItemDemand,
  lootKeyName,
  lootKeyOf,
  type RosterWish,
} from 'pages/WishlistPage/rosterLoot';
import type { ImportedLootRow } from 'services/tracking.service';

/** États de progression filtrables dans le suivi. */
export const PROGRESS_FILTERS = ['all', 'missing', 'complete', 'contested', 'no_wishlist'] as const;
export type ProgressFilter = (typeof PROGRESS_FILTERS)[number];

export interface GearProgress {
  /** Vœu de chaque emplacement, pour l'affichage en icônes. */
  itemsBySlot: Record<string, RosterWish>;
  /** Objets distincts de la wishlist (un objet voulu dans deux emplacements compte une fois). */
  total: number;
  /** Objets distincts déjà reçus. */
  received: number;
  /** Part reçue, de 0 à 100. */
  percent: number;
  /**
   * Objets encore attendus qu'au moins un autre personnage attend aussi : le
   * même objet, ou une pièce du même jeton (SIMS-167).
   */
  contested: number[];
  /** Butins importés de RCLootCouncil pour ce personnage. */
  loots: number;
  /** Date du dernier butin importé (format de l'addon), null sans butin. */
  lastLootDate: string | null;
}

const EMPTY_LOOTS: ImportedLootRow[] = [];

type CharacterWishes = {
  itemsBySlot: Record<string, RosterWish>;
  /** Par objet : reçu, et sa clé de butin (le jeton d'une pièce de set). */
  items: Map<number, { got: boolean; key: number }>;
};

/** Progression de chaque personnage qui a une wishlist ou des butins importés. */
export function buildGearProgress(
  wishes: RosterWish[],
  demand: Map<number, ItemDemand>,
  lootsByCharacter: Record<number, ImportedLootRow[]>,
): Map<number, GearProgress> {
  const byCharacter = new Map<number, CharacterWishes>();
  for (const wish of wishes) {
    if (wish.itemId == null) continue;
    const entry: CharacterWishes = byCharacter.get(wish.character.id) ?? {
      itemsBySlot: {},
      items: new Map(),
    };
    entry.itemsBySlot[wish.slot] = wish;
    entry.items.set(wish.itemId, {
      got: Boolean(entry.items.get(wish.itemId)?.got || wish.received),
      key: lootKeyOf(wish),
    });
    byCharacter.set(wish.character.id, entry);
  }

  const progress = new Map<number, GearProgress>();
  const ids = new Set([...byCharacter.keys(), ...Object.keys(lootsByCharacter).map(Number)]);
  for (const id of ids) {
    if (!id) continue;
    const entry = byCharacter.get(id);
    const items = entry ? [...entry.items.entries()] : [];
    const received = items.filter(([, { got }]) => got).length;
    const contested = items
      .filter(([, { got, key }]) => !got && (demand.get(key)?.seeking ?? 0) > 1)
      .map(([itemId]) => itemId);
    // Les butins arrivent du plus récent au plus ancien (ordre de l'API).
    const loots = lootsByCharacter[id] ?? EMPTY_LOOTS;
    progress.set(id, {
      itemsBySlot: entry?.itemsBySlot ?? {},
      total: items.length,
      received,
      percent: items.length > 0 ? Math.round((received / items.length) * 100) : 0,
      contested,
      loots: loots.length,
      lastLootDate: loots[0]?.date ?? null,
    });
  }
  return progress;
}

/** Le personnage correspond-il à l'état de progression choisi ? */
export function matchesProgress(
  progress: GearProgress | undefined,
  filter: ProgressFilter,
): boolean {
  const total = progress?.total ?? 0;
  const received = progress?.received ?? 0;
  switch (filter) {
    case 'all':
      return true;
    case 'no_wishlist':
      return total === 0;
    case 'complete':
      return total > 0 && received === total;
    case 'missing':
      return total > 0 && received < total;
    case 'contested':
      return (progress?.contested.length ?? 0) > 0;
  }
}

/** Nombre de personnages dans chaque état de progression. */
export function countByProgress(
  characterIds: number[],
  progressById: Map<number, GearProgress>,
): Record<ProgressFilter, number> {
  const counts = Object.fromEntries(PROGRESS_FILTERS.map((f) => [f, 0])) as Record<
    ProgressFilter,
    number
  >;
  for (const id of characterIds) {
    for (const filter of PROGRESS_FILTERS) {
      if (matchesProgress(progressById.get(id), filter)) counts[filter] += 1;
    }
  }
  return counts;
}

/**
 * Le personnage veut-il cet objet ? `lootKey` est une clé de butin : un jeton
 * vaut pour toutes ses pièces (SIMS-167).
 */
export function wantsItem(progress: GearProgress | undefined, lootKey: number): boolean {
  return (
    !!progress &&
    Object.values(progress.itemsBySlot).some(
      (w) => w.itemId === lootKey || lootKeyOf(w) === lootKey,
    )
  );
}

export interface WishedItemOption {
  /** Clé de butin : l'objet, ou le jeton de ses pièces de set. */
  itemId: number;
  name: string;
  /** Personnages qui l'attendent encore. */
  seeking: number;
  /** Personnages qui l'ont déjà reçu. */
  received: number;
}

/**
 * Objets des wishlists du roster, les plus disputés d'abord (filtre par objet).
 * Les pièces d'un même jeton forment une seule entrée, au nom du jeton (SIMS-167).
 */
export function wishedItemOptions(
  wishes: RosterWish[],
  demand: Map<number, ItemDemand>,
): WishedItemOption[] {
  const names = new Map<number, string>();
  for (const wish of wishes) {
    const key = wish.itemId == null ? null : lootKeyOf(wish);
    if (key != null && !names.has(key)) names.set(key, lootKeyName(wish));
  }
  return [...demand.values()]
    .map((d) => ({
      itemId: d.itemId,
      name: names.get(d.itemId) ?? `#${d.itemId}`,
      seeking: d.seeking,
      received: d.received,
    }))
    .sort((a, b) => b.seeking - a.seeking || a.name.localeCompare(b.name));
}
