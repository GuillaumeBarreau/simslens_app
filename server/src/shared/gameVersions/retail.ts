/**
 * World of Warcraft Retail : royaumes nommés, extensions et saisons.
 *
 * Les règles d'objets par classe et par spé restent celles, historiques, de
 * shared/constants/wow.js (armure principale de la classe, armes par spé) :
 * les classes ci-dessous les reprennent sans les recopier.
 */

import { CLASS_RESTRICTIONS, ID_TO_CLASS } from '../constants/wow';
import type { GameVersionClass, GameVersionDefinition } from './types';

/** Classes qui tiennent une arme à une main en main gauche (au moins une spé). */
const RETAIL_DUAL_WIELD = new Set([
  'warrior',
  'rogue',
  'death_knight',
  'shaman',
  'monk',
  'demon_hunter',
]);

const classRestrictions = CLASS_RESTRICTIONS as Record<
  number,
  { armor: number[]; weapon: number[] }
>;

const RETAIL_CLASSES: GameVersionClass[] = Object.entries(
  ID_TO_CLASS as Record<string, string>,
).map(([id, key]) => ({
  id: Number(id),
  key,
  armor: classRestrictions[Number(id)].armor,
  weapons: classRestrictions[Number(id)].weapon,
  dualWield: RETAIL_DUAL_WIELD.has(key),
}));

export const RETAIL: GameVersionDefinition = {
  id: 'retail',
  label: 'Retail',
  scopes: [
    { extension: 'The-War-Within', seasons: ['season-03'] },
    { extension: 'Midnight', seasons: ['season-02', 'season-01'] },
  ],
  continuousProgression: false,
  defaultScope: null,
  regions: [
    { code: 'EU', apiRegion: 'eu', blizzardRegionId: 3 },
    { code: 'NA', apiRegion: 'us', blizzardRegionId: 1, alias: true },
    { code: 'US', apiRegion: 'us', blizzardRegionId: 1 },
    { code: 'KR', apiRegion: 'kr', blizzardRegionId: 2 },
    { code: 'TW', apiRegion: 'tw', blizzardRegionId: 4 },
    { code: 'CN', apiRegion: 'cn', blizzardRegionId: 5 },
  ],
  rulesets: null,
  difficulties: ['lfr', 'normal', 'heroic', 'mythic'],
  blizzard: { namespaceSuffix: '', renderRegionPrefix: '' },
  itemKeyOffset: 0,
  wowheadSegment: '',
  slotInventoryTypes: null,
  classes: RETAIL_CLASSES,
  oneOwnedGuildPerUser: false,
  features: {
    droptimizer: true,
    mythicPlus: true,
    talents: true,
    enchantChecks: true,
    blizzardCharacterSync: true,
    inviteCharacterClaim: false,
    guildValidation: true,
    upgradeTracks: true,
    lootImport: true,
    guildRoster: true,
    gearSources: false,
  },
};
