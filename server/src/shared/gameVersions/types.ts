/**
 * Forme d'une version de World of Warcraft dans le registre.
 *
 * Une version se décrit entièrement par une définition (retail.ts, forever.ts) :
 * le reste du code lit ces champs, jamais l'identifiant d'une version.
 * Voir docs/game-versions/README.md.
 */

export type GameVersionId = 'retail' | 'forever';

/** Région d'API Blizzard (hôte <apiRegion>.api.blizzard.com). */
export type ApiRegion = 'eu' | 'us' | 'kr' | 'tw' | 'cn';

export interface GameVersionRegion {
  /** Code stocké en base (regions.name, realms.region, characters.region). */
  code: string;
  apiRegion: ApiRegion;
  /** Id de région Blizzard (/data/wow/region/{id}), quand il est vérifié. */
  blizzardRegionId: number | null;
  /** Code accepté pour les données existantes, mais pas proposé à la création (doublon). */
  alias?: boolean;
}

export interface GameVersionRuleset {
  /** Slug stocké dans servers.slug / realms.server / characters.realm. */
  slug: string;
  name: string;
  /** Id Blizzard (/data/wow/ruleset/{id}) ; null tant que le ruleset n'est pas ouvert. */
  blizzardId: number | null;
  /** Ruleset annoncé mais pas encore ouvert (ex. Hardcore). */
  upcoming?: boolean;
}

/** Portée de contenu servie dans les URL (/:guild/:extension/:season). */
export interface GameVersionScope {
  extension: string;
  /** Saisons de l'extension, la plus récente d'abord. */
  seasons: string[];
}

/**
 * Classe jouable d'une version et ce qu'elle peut porter.
 * Sous-classes d'objet Blizzard (/data/wow/item-class/{2|4}) :
 * armes (classe 2) — 0 hache 1M, 1 hache 2M, 2 arc, 3 fusil, 4 masse 1M,
 * 5 masse 2M, 6 arme d'hast, 7 épée 1M, 8 épée 2M, 10 bâton, 13 arme de pugilat,
 * 15 dague, 16 arme de jet, 18 arbalète, 19 baguette ;
 * armures (classe 4) — 0 divers, 1 tissu, 2 cuir, 3 mailles, 4 plaques,
 * 6 bouclier, 7 libram, 8 idole, 9 totem.
 */
export interface GameVersionClass {
  /** Id Blizzard de la classe (/data/wow/playable-class/{id}). */
  id: number;
  /** Nom normalisé, stocké dans characters.class (ex. death_knight). */
  key: string;
  /** Sous-classes d'armure portables (classe d'objet 4). */
  armor: number[];
  /** Sous-classes d'arme maniables (classe d'objet 2). */
  weapons: number[];
  /** Ambidextrie : une arme à une main en main gauche. */
  dualWield: boolean;
}

export interface GameVersionFeatures {
  /** Sims Raidbots / QE (Droptimizer) et écrans de gains. */
  droptimizer: boolean;
  /** Mythique+, clés, score Raider.io. */
  mythicPlus: boolean;
  /** Arbres de talents importés de Blizzard. */
  talents: boolean;
  /** Contrôle des enchantements et gemmes. */
  enchantChecks: boolean;
  /**
   * Personnages du compte Battle.net : liste, liaison et mise à jour (spé,
   * vignette, niveau d'objet quand l'API le donne) par l'API Blizzard.
   */
  blizzardCharacterSync: boolean;
  /**
   * Liaison d'un personnage par un code d'invitation, sans Battle.net : pour
   * les personnages que l'API ne publie pas encore (WoW Forever : avant le
   * niveau 10 ou avant la première déconnexion).
   */
  inviteCharacterClaim: boolean;
  /** Vérification de l'existence de la guilde par l'API Blizzard. */
  guildValidation: boolean;
  /** Paliers d'amélioration (Myth/Hero/…) dans les niveaux d'objet. */
  upgradeTracks: boolean;
  /**
   * Import du butin RCLootCouncil (CSV ou compagnon). Les ids d'objets de
   * l'addon sont lus comme des ids Retail : une version à plage d'ids réservée
   * en est exclue tant que la conversion n'est pas faite et vérifiée.
   */
  lootImport: boolean;
  /** Lecture et import du roster de guilde Blizzard. */
  guildRoster: boolean;
  /**
   * Wishlist ouverte à l'équipement hors raid (artisanat, JcJ, donjons…), rangé
   * par source (`items.source`) : le joueur choisit d'abord la catégorie.
   */
  gearSources: boolean;
}

export type GameVersionFeature = keyof GameVersionFeatures;

export interface GameVersionDefinition {
  id: GameVersionId;
  label: string;
  /** Portées servies dans les URL, dans l'ordre d'affichage. */
  scopes: GameVersionScope[];
  /** Progression continue : les raids s'ajoutent sans notion de saison. */
  continuousProgression: boolean;
  /**
   * Portée d'accueil imposée. null pour Retail : l'extension et la saison
   * courantes viennent de la configuration du front (VITE_WOW_EXTENSION…).
   */
  defaultScope: { extension: string; season: string } | null;
  regions: GameVersionRegion[];
  /**
   * Version sans royaumes nommés : un méga-royaume par ruleset et par région,
   * personnages identifiés par nom + nom de famille. null : royaumes nommés.
   */
  rulesets: GameVersionRuleset[] | null;
  difficulties: string[];
  blizzard: {
    /** Suffixe des namespaces ('' : static-eu ; '-forever' : static-forever-eu). */
    namespaceSuffix: string;
    /**
     * Préfixe de la région dans les images de personnage
     * (render.worldofwarcraft.com/<préfixe><région>/character/…).
     */
    renderRegionPrefix: string;
  };
  /**
   * Décalage de l'id interne des objets (items.id) par rapport à l'id Blizzard.
   * Les ids Blizzard de deux versions se recouvrent : chaque version autre que
   * Retail reçoit une plage réservée.
   */
  itemKeyOffset: number;
  /** Segment Wowhead : wowhead.com/<segment>/item=… ('' pour Retail). */
  wowheadSegment: string;
  /**
   * Emplacements de la wishlist et types d'objet (InventoryType) de chacun.
   * null pour Retail : emplacements et règles historiques par spé
   * (shared/constants/wow.js).
   */
  slotInventoryTypes: Record<string, number[]> | null;
  /** Classes jouables de la version. */
  classes: GameVersionClass[];
  /**
   * Un joueur ne possède qu'une guilde dans la version. Retail : false,
   * comportement historique (plusieurs guildes possédées).
   */
  oneOwnedGuildPerUser: boolean;
  features: GameVersionFeatures;
}
