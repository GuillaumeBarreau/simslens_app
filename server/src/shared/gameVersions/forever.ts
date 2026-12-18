/**
 * WoW Forever (sortie le 4 novembre 2026, raids ouverts le 9 décembre 2026).
 *
 * Sans royaumes : un méga-royaume par ruleset et par région, personnages et
 * guildes adressés sans royaume dans l'API (namespaces *-forever-<région>).
 * Chaque donnée ci-dessous est sourcée dans docs/game-versions/forever.md.
 */

import type { GameVersionClass, GameVersionDefinition } from './types';

/**
 * Les 9 classes de l'API (/data/wow/playable-class/index, namespace
 * static-1.60.1_70399-forever-eu, relevé le 2026-12-10).
 *
 * Maîtrises : l'API n'en publie aucune. Table des maîtres d'armes de WoW
 * Forever (warcrafttavern.com/forever/guides/weapon-trainers), dont les
 * changements par rapport au jeu d'origine sont confirmés par Blizzard
 * (haches à une main des voleurs, armes à deux mains des chamans de base),
 * recoupée le 2026-12-10 avec l'équipement porté par 93 personnages de
 * l'API (/profile/wow/character/{slug}/equipment) : aucune contradiction,
 * et chaque cas nouveau observé (voleur + hache 1M, druide + arme d'hast,
 * chaman + hache et masse 2M, paladin + bouclier et libram, druide + idole,
 * chaman + totem). Ambidextrie : guerrier, voleur et chasseur, les seules
 * classes observées avec une arme en main gauche.
 * Armures : tout ce que la classe peut porter au niveau maximum, pas
 * seulement son armure principale (un guerrier peut porter des mailles).
 */
const FOREVER_CLASSES: GameVersionClass[] = [
  {
    id: 1,
    key: 'warrior',
    armor: [0, 1, 2, 3, 4, 6],
    weapons: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 13, 15, 16, 18],
    dualWield: true,
  },
  {
    id: 2,
    key: 'paladin',
    armor: [0, 1, 2, 3, 4, 6, 7],
    weapons: [0, 1, 4, 5, 6, 7, 8],
    dualWield: false,
  },
  {
    id: 3,
    key: 'hunter',
    armor: [0, 1, 2, 3],
    weapons: [0, 1, 2, 3, 6, 7, 8, 10, 13, 15, 16, 18],
    dualWield: true,
  },
  {
    id: 4,
    key: 'rogue',
    armor: [0, 1, 2],
    weapons: [0, 2, 3, 4, 7, 13, 15, 16, 18],
    dualWield: true,
  },
  { id: 5, key: 'priest', armor: [0, 1], weapons: [4, 10, 15, 19], dualWield: false },
  {
    id: 7,
    key: 'shaman',
    armor: [0, 1, 2, 3, 6, 9],
    weapons: [0, 1, 4, 5, 10, 13, 15],
    dualWield: false,
  },
  { id: 8, key: 'mage', armor: [0, 1], weapons: [7, 10, 15, 19], dualWield: false },
  { id: 9, key: 'warlock', armor: [0, 1], weapons: [7, 10, 15, 19], dualWield: false },
  {
    id: 11,
    key: 'druid',
    armor: [0, 1, 2, 8],
    weapons: [4, 5, 6, 10, 13, 15],
    dualWield: false,
  },
];

export const FOREVER: GameVersionDefinition = {
  id: 'forever',
  label: 'WoW Forever',
  scopes: [{ extension: 'Forever', seasons: ['progression'] }],
  continuousProgression: true,
  defaultScope: { extension: 'Forever', season: 'progression' },
  /** Ids vérifiés sur /data/wow/region/index (dynamic-forever-<r>) le 2026-12-10. */
  regions: [
    { code: 'EU', apiRegion: 'eu', blizzardRegionId: 93 },
    { code: 'NA', apiRegion: 'us', blizzardRegionId: 91 },
    { code: 'KR', apiRegion: 'kr', blizzardRegionId: 92 },
    { code: 'TW', apiRegion: 'tw', blizzardRegionId: 94 },
  ],
  /** Ids vérifiés sur /data/wow/ruleset/index (dynamic-forever-eu) le 2026-12-10. */
  rulesets: [
    { slug: 'normal', name: 'Normal', blizzardId: 2 },
    { slug: 'pvp', name: 'PvP', blizzardId: 1 },
    { slug: 'rp', name: 'RP', blizzardId: 3 },
    { slug: 'rp-pvp', name: 'RP-PvP', blizzardId: 15 },
    { slug: 'hardcore', name: 'Hardcore', blizzardId: null, upcoming: true },
  ],
  difficulties: ['normal'],
  blizzard: { namespaceSuffix: '-forever', renderRegionPrefix: 'forever-' },
  itemKeyOffset: 1_000_000_000,
  wowheadSegment: 'forever',
  /**
   * Types InventoryType (warcraft.wiki.gg/wiki/Enum.InventoryType) lus sur les
   * infobulles Wowhead Forever. Emplacement à distance comme dans le jeu
   * d'origine : arcs (15), armes de jet (25), fusils, arbalètes et baguettes
   * (26), reliques (28). Ce qu'une classe peut porter : `classes`.
   */
  slotInventoryTypes: {
    head: [1],
    neck: [2],
    shoulders: [3],
    back: [16],
    chest: [5, 20],
    wrists: [9],
    hands: [10],
    waist: [6],
    legs: [7],
    feet: [8],
    finger1: [11],
    finger2: [11],
    trinket1: [12],
    trinket2: [12],
    main_hand: [13, 21],
    off_hand: [13, 14, 22, 23],
    two_hand: [17],
    ranged: [15, 25, 26, 28],
  },
  classes: FOREVER_CLASSES,
  oneOwnedGuildPerUser: true,
  features: {
    droptimizer: false,
    mythicPlus: false,
    talents: false,
    enchantChecks: false,
    blizzardCharacterSync: true,
    inviteCharacterClaim: true,
    guildValidation: false,
    upgradeTracks: false,
    // Import RCLootCouncil : ids convertis vers la plage Forever et joueurs
    // reconnus par leur prénom (SIMS-161, api/item_import/lootImportVersion.ts).
    lootImport: true,
    guildRoster: true,
    gearSources: true,
  },
};
