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
    /** Roster de la guilde (SIMS-159) ; null : non assigné. */
    rosterId?: number | null;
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
  /** Une seule source attribue l'objet à ce boss : en attente de confirmation. */
  unconfirmed?: boolean;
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
      ...(entry.item.unconfirmed ? { unconfirmed: true } : {}),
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

/** Clé stable d'un groupe du tableau de butin : un boss, ou une catégorie hors boss. */
export function lootGroupKey(group: Pick<LootDemandGroup, 'bossId' | 'source'>): string {
  return group.bossId != null ? `boss-${group.bossId}` : `source-${group.source ?? 'none'}`;
}

/** Personnage du roster, avec ou sans wishlist. */
export interface RosterMemberCharacter {
  id: number;
  name: string;
  class: string;
  spec?: string | null;
  thumbnail?: string | null;
  region?: string | null;
  specializationId?: number | null;
}

export interface RosterMember {
  character: RosterMemberCharacter;
  /** Vœux de la spé affichée, par emplacement ; vide sans wishlist. */
  itemsBySlot: Record<string, RosterWish>;
}

/**
 * Membres du roster (SIMS-128) : ceux qui ont une wishlist, puis les
 * personnages de la guilde qui n'en ont pas encore, pour les voir aussi.
 */
export function buildRosterMembers(
  wishes: RosterWish[],
  characters: RosterMemberCharacter[] = [],
): RosterMember[] {
  const byId = new Map<number, RosterMember>();
  for (const wish of wishes) {
    const member = byId.get(wish.character.id) ?? { character: wish.character, itemsBySlot: {} };
    member.itemsBySlot[wish.slot] = wish;
    byId.set(wish.character.id, member);
  }
  for (const character of characters) {
    if (!byId.has(character.id)) byId.set(character.id, { character, itemsBySlot: {} });
  }
  return [...byId.values()];
}

export interface MemberMatch {
  member: RosterMember;
  /** Emplacements dont l'objet fait partie de la sélection. */
  matchedSlots: string[];
  /** Objets distincts de la sélection que le personnage cherche encore. */
  seeking: number;
  /** Objets distincts de la sélection qu'il a déjà reçus. */
  received: number;
}

/**
 * Membres concernés par une sélection d'objets (un objet, ou tout le butin
 * d'un boss). Sans sélection (`null`), tous les membres, dans l'ordre reçu.
 * Avec sélection : seuls ceux qui veulent au moins un de ces objets, ceux qui
 * cherchent encore le plus d'objets d'abord, les personnages déjà servis en
 * dernier, puis par nom.
 */
export function matchMembers(members: RosterMember[], itemIds: Set<number> | null): MemberMatch[] {
  if (!itemIds) {
    return members.map((member) => ({ member, matchedSlots: [], seeking: 0, received: 0 }));
  }
  const matches: MemberMatch[] = [];
  for (const member of members) {
    const matchedSlots: string[] = [];
    const receivedByItem = new Map<number, boolean>();
    for (const [slot, wish] of Object.entries(member.itemsBySlot)) {
      if (!itemIds.has(wish.itemId)) continue;
      matchedSlots.push(slot);
      receivedByItem.set(wish.itemId, Boolean(receivedByItem.get(wish.itemId) || wish.received));
    }
    if (matchedSlots.length === 0) continue;
    const received = [...receivedByItem.values()].filter(Boolean).length;
    matches.push({ member, matchedSlots, received, seeking: receivedByItem.size - received });
  }
  return matches.sort(
    (a, b) =>
      b.seeking - a.seeking ||
      b.received - a.received ||
      a.member.character.name.localeCompare(b.member.character.name),
  );
}

export interface RosterLootSummary {
  members: number;
  /** Personnages qui ont au moins un vœu. */
  withWishlist: number;
  /** Objets distincts qu'au moins un personnage cherche encore. */
  itemsSought: number;
  /** Vœux encore à servir (un par personnage et par objet). */
  wishesPending: number;
}

export function summarizeRosterLoot(members: RosterMember[]): RosterLootSummary {
  const wishes = members.flatMap((member) => Object.values(member.itemsBySlot));
  const demand = [...buildItemDemand(wishes).values()];
  return {
    members: members.length,
    withWishlist: members.filter((member) => Object.keys(member.itemsBySlot).length > 0).length,
    itemsSought: demand.filter((item) => item.seeking > 0).length,
    wishesPending: demand.reduce((sum, item) => sum + item.seeking, 0),
  };
}

export interface MemberWishes {
  /** Objets distincts encore recherchés. */
  seeking: RosterWish[];
  /** Objets distincts déjà attribués au personnage. */
  received: RosterWish[];
}

/**
 * Vœux de chaque personnage, recherchés ou déjà obtenus (suivi du roster,
 * SIMS-159). Un objet voulu dans deux emplacements ne compte qu'une fois ;
 * il est obtenu dès que l'un de ses vœux l'est.
 */
export function summarizeWishesByCharacter(wishes: RosterWish[]): Map<number, MemberWishes> {
  const byCharacter = new Map<number, Map<number, RosterWish>>();
  for (const wish of wishes) {
    if (wish.itemId == null) continue;
    const items = byCharacter.get(wish.character.id) ?? new Map<number, RosterWish>();
    const known = items.get(wish.itemId);
    if (!known || (wish.received && !known.received)) items.set(wish.itemId, wish);
    byCharacter.set(wish.character.id, items);
  }
  const out = new Map<number, MemberWishes>();
  for (const [characterId, items] of byCharacter) {
    const all = [...items.values()];
    out.set(characterId, {
      seeking: all.filter((wish) => !wish.received),
      received: all.filter((wish) => wish.received),
    });
  }
  return out;
}
