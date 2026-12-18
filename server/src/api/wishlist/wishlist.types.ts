/** Source d'un objet (SIMS-118). `other` : tout le reste, non vérifié. */
export const ITEM_SOURCES = ['raid', 'craft', 'pvp', 'other'] as const;
export type ItemSource = (typeof ITEM_SOURCES)[number];

export interface Item {
  id: number;
  name: string;
  icon: string;
  quality: number;
  itemLevel: number;
  inventoryType: number | null;
  itemClass: number | null;
  itemSubClass: number | null;
  allowableClasses: string | null;
  bossName?: string;
  /** Raid du boss (versions à progression continue : plusieurs raids par portée). */
  raidName?: string | null;
  /** Pièce de set obtenue par un jeton (Retail, et WoW Forever depuis SIMS-161). */
  isToken?: boolean;
  /** Jeton qui donne la pièce (WoW Forever) ; null quand l'objet est le jeton lui-même. */
  tokenName?: string | null;
  /** Ensemble de la pièce et spécialisations visées (WoW Forever, SIMS-161). */
  setName?: string | null;
  specs?: string[];
  gameVersion?: string;
  /** Id Blizzard dans la version de l'objet (lien Wowhead). */
  blizzardId?: number | null;
  /** Catégorie de l'objet, quand la version la renseigne. */
  source?: string | null;
  /** Rôle visé par l'objet (tank, healer, dps), quand la version le renseigne (SIMS-126). */
  role?: string | null;
}

export interface WishlistItem {
  itemId: number | null;
  itemName?: string;
  icon?: string;
  ilvl?: number;
  quality?: string;
  priority: number;
}

export interface Wishlist {
  [slot: string]: WishlistItem;
}

export interface UpdateWishlistItemInput {
  itemId: number | null;
  priority: number;
  specializationId: number;
}

export interface CopyWishlistFromCharacterInput {
  targetSpecializationId: number;
  sourceSpecializationId: number;
}

export interface GetAvailableItemsInput {
  slot: string;
  extension: string;
  season: string;
  classId?: number | null;
}

/** Query de GET /characters/:id/wishlist/status (SIMS-205). */
export interface WishlistStatusQuery {
  specializationId: number;
  difficulty: string;
}

/** Query de GET /characters/:id/wishlist/:slot/alternatives (SIMS-205). */
export interface WishlistSlotAlternativesQuery extends WishlistStatusQuery {
  extension: string;
  season: string;
}

export interface WishlistCopyResult {
  success: boolean;
  count: number;
}
