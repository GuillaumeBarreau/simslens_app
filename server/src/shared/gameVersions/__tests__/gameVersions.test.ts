import fs from 'node:fs';
import path from 'node:path';

import {
  apiRegionOf,
  blizzardNamespace,
  classOf,
  extensionsOf,
  GAME_VERSION_IDS,
  GAME_VERSIONS,
  gameVersionOfExtension,
  hasFeature,
  isRealmless,
  isRegionOf,
  isRulesetOf,
  resolveGameVersion,
  rulesetByBlizzardId,
  selectableRegionsOf,
  supportsFeature,
  toBlizzardItemId,
  toInternalItemId,
  wishlistSlotsOf,
} from '..';
import { canClassEquip } from '../proficiency';
import { listPublicGameVersions } from '../publicConfig';

const DATA = path.join(__dirname, '../../../scripts/data/forever');
const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));

describe('registre des versions du jeu', () => {
  it('résout une version inconnue ou absente en Retail', () => {
    expect(resolveGameVersion('forever')).toBe('forever');
    expect(resolveGameVersion('classic')).toBe('retail');
    expect(resolveGameVersion(undefined)).toBe('retail');
    expect(resolveGameVersion('hasOwnProperty')).toBe('retail');
  });

  it('rattache les extensions d’URL à leur version', () => {
    expect(extensionsOf('retail')).toEqual(['The-War-Within', 'Midnight']);
    expect(gameVersionOfExtension('Forever')).toBe('forever');
    expect(gameVersionOfExtension('Midnight')).toBe('retail');
    expect(gameVersionOfExtension(null)).toBe('retail');
  });

  it('n’attribue chaque extension qu’à une seule version', () => {
    const all = GAME_VERSION_IDS.flatMap(extensionsOf);
    expect(new Set(all).size).toBe(all.length);
  });

  it('garde les ids Retail tels quels et place Forever dans sa plage réservée', () => {
    expect(toInternalItemId('retail', 17_064)).toBe(17_064);
    expect(toInternalItemId('forever', 17_064)).toBe(1_000_017_064);
    expect(toBlizzardItemId('forever', 1_000_017_064)).toBe(17_064);
    expect(toBlizzardItemId('retail', 17_064)).toBe(17_064);
  });

  it('construit les namespaces Blizzard de chaque version', () => {
    expect(blizzardNamespace('retail', 'static', 'EU')).toBe('static-eu');
    expect(blizzardNamespace('forever', 'dynamic', 'us')).toBe('dynamic-forever-us');
    expect(blizzardNamespace('forever', 'profile', 'eu')).toBe('profile-forever-eu');
  });

  it('n’accepte pour Forever que ses régions (pas de Chine)', () => {
    expect(apiRegionOf('forever', 'NA')).toBe('us');
    expect(apiRegionOf('forever', 'eu')).toBe('eu');
    expect(isRegionOf('forever', 'CN')).toBe(false);
    expect(isRegionOf('forever', 'US')).toBe(false);
    expect(isRegionOf('retail', 'CN')).toBe(true);
    expect(GAME_VERSIONS.forever.regions.map((r) => r.blizzardRegionId)).toEqual([93, 91, 92, 94]);
  });

  it('ne propose pas les codes de région en double (NA = US en Retail)', () => {
    expect(selectableRegionsOf('retail')).toEqual(['EU', 'US', 'KR', 'TW', 'CN']);
    expect(isRegionOf('retail', 'NA')).toBe(true);
    expect(selectableRegionsOf('forever')).toEqual(['EU', 'NA', 'KR', 'TW']);
  });

  it('n’ouvre que les rulesets disponibles (hardcore annoncé, pas ouvert)', () => {
    expect(['normal', 'pvp', 'rp', 'rp-pvp'].every((s) => isRulesetOf('forever', s))).toBe(true);
    expect(isRulesetOf('forever', 'hardcore')).toBe(false);
    expect(isRulesetOf('retail', 'normal')).toBe(false);
  });

  it('retrouve un ruleset Forever par son id Blizzard (1, 2, 3, 15)', () => {
    expect(rulesetByBlizzardId('forever', 2)?.slug).toBe('normal');
    expect(rulesetByBlizzardId('forever', 1)?.slug).toBe('pvp');
    expect(rulesetByBlizzardId('forever', 3)?.slug).toBe('rp');
    expect(rulesetByBlizzardId('forever', 15)?.slug).toBe('rp-pvp');
    expect(rulesetByBlizzardId('forever', 99)).toBeNull();
    expect(rulesetByBlizzardId('retail', 2)).toBeNull();
  });

  it('distingue les versions sans royaume', () => {
    expect(isRealmless('forever')).toBe(true);
    expect(isRealmless('retail')).toBe(false);
  });

  it('garde toutes les fonctionnalités Blizzard de Retail, sauf la liaison par invitation', () => {
    for (const feature of Object.keys(GAME_VERSIONS.retail.features)) {
      const key = feature as keyof typeof GAME_VERSIONS.retail.features;
      // Propres à Forever : revendication par invitation, équipement hors raid.
      expect(hasFeature('retail', key)).toBe(
        !['inviteCharacterClaim', 'gearSources'].includes(key),
      );
    }
    expect(supportsFeature({ gameVersion: 'forever' }, 'blizzardCharacterSync')).toBe(true);
    expect(supportsFeature({ gameVersion: 'forever' }, 'inviteCharacterClaim')).toBe(true);
    expect(hasFeature('forever', 'gearSources')).toBe(true);
    // Import RCLootCouncil ouvert à Forever, ids convertis (SIMS-161).
    expect(supportsFeature({ gameVersion: 'forever' }, 'lootImport')).toBe(true);
    expect(supportsFeature({ gameVersion: null }, 'lootImport')).toBe(true);
    expect(supportsFeature({}, 'mythicPlus')).toBe(true);
  });

  it('donne à Forever l’emplacement à distance, à Retail ses emplacements historiques', () => {
    expect(wishlistSlotsOf('forever')).toContain('ranged');
    expect(wishlistSlotsOf('retail')).not.toContain('ranged');
    expect(wishlistSlotsOf('retail')).toHaveLength(17);
  });
});

describe('classes et maîtrises', () => {
  it('reprend pour Retail les 13 classes et leurs règles historiques', () => {
    expect(GAME_VERSIONS.retail.classes.map((c) => c.id)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
    ]);
    expect(classOf('retail', 'death_knight')?.armor).toEqual([4]);
  });

  it('n’ouvre en Forever que les 9 classes de l’API Blizzard', () => {
    const { classes } = readJson('specializations.json');
    expect(GAME_VERSIONS.forever.classes.map((c) => c.id)).toEqual(
      classes.map((c: { id: number }) => c.id),
    );
    expect(classOf('forever', 'death_knight')).toBeNull();
    expect(classOf('forever', 6)).toBeNull();
    expect(classOf('forever', 'druid')?.id).toBe(11);
  });

  it('a une spécialisation Forever pour chaque classe Forever, et inversement', () => {
    const { specializations } = readJson('specializations.json');
    const specClasses = new Set(specializations.map((s: { class: string }) => s.class));
    expect(new Set(GAME_VERSIONS.forever.classes.map((c) => c.key))).toEqual(specClasses);
  });

  it('permet chaque objet porté par un personnage Forever observé dans l’API', () => {
    const { observations } = readJson('equipment-observations.json');
    expect(observations.length).toBeGreaterThan(100);
    for (const o of observations) {
      const playable = classOf('forever', o.classId);
      expect(playable, `classe ${o.classId}`).not.toBeNull();
      const allowed = canClassEquip(
        playable!,
        { itemClass: o.itemClass, itemSubClass: o.itemSubClass, inventoryType: 13 },
        o.slot,
      );
      expect(allowed, `${playable!.key} ${o.itemClass}:${o.itemSubClass} (${o.slot})`).toBe(true);
    }
  });

  it('applique les changements de WoW Forever confirmés par Blizzard', () => {
    const rogue = classOf('forever', 'rogue')!;
    const shaman = classOf('forever', 'shaman')!;
    const druid = classOf('forever', 'druid')!;
    expect(canClassEquip(rogue, { itemClass: 2, itemSubClass: 0 })).toBe(true); // hache 1M
    expect(canClassEquip(shaman, { itemClass: 2, itemSubClass: 1 })).toBe(true); // hache 2M
    expect(canClassEquip(shaman, { itemClass: 2, itemSubClass: 5 })).toBe(true); // masse 2M
    expect(canClassEquip(druid, { itemClass: 2, itemSubClass: 6 })).toBe(true); // arme d'hast
  });

  it('refuse les armes et armures qu’une classe Forever ne maîtrise pas', () => {
    const mage = classOf('forever', 'mage')!;
    const priest = classOf('forever', 'priest')!;
    const druid = classOf('forever', 'druid')!;
    const hunter = classOf('forever', 'hunter')!;
    expect(canClassEquip(mage, { itemClass: 2, itemSubClass: 1 })).toBe(false); // hache 2M
    expect(canClassEquip(priest, { itemClass: 2, itemSubClass: 7 })).toBe(false); // épée 1M
    expect(canClassEquip(druid, { itemClass: 4, itemSubClass: 6 })).toBe(false); // bouclier
    expect(canClassEquip(druid, { itemClass: 4, itemSubClass: 3 })).toBe(false); // mailles
    expect(canClassEquip(hunter, { itemClass: 2, itemSubClass: 4 })).toBe(false); // masse
    expect(canClassEquip(mage, { itemClass: 4, itemSubClass: 7 })).toBe(false); // libram
  });

  it('laisse les accessoires, objets divers et objets sans classe à toutes les classes', () => {
    const mage = classOf('forever', 'mage')!;
    expect(canClassEquip(mage, { itemClass: 4, itemSubClass: 1, inventoryType: 16 })).toBe(true);
    expect(canClassEquip(mage, { itemClass: 4, itemSubClass: 0, inventoryType: 23 })).toBe(true);
    expect(canClassEquip(mage, { itemClass: 15, itemSubClass: 0 })).toBe(true);
    expect(canClassEquip(mage, {})).toBe(true);
    // Retail : un guerrier (plaques, bouclier) garde capes et bijoux.
    const warrior = classOf('retail', 'warrior')!;
    expect(canClassEquip(warrior, { itemClass: 4, itemSubClass: 1, inventoryType: 16 })).toBe(true);
  });

  it('réserve l’arme en main gauche aux classes ambidextres', () => {
    const warrior = classOf('forever', 'warrior')!;
    const shaman = classOf('forever', 'shaman')!;
    const oneHandAxe = { itemClass: 2, itemSubClass: 0, inventoryType: 13 };
    expect(canClassEquip(warrior, oneHandAxe, 'off_hand')).toBe(true);
    expect(canClassEquip(shaman, oneHandAxe, 'off_hand')).toBe(false);
    expect(canClassEquip(shaman, oneHandAxe, 'main_hand')).toBe(true);
    // Un bouclier en main gauche reste un bouclier.
    expect(
      canClassEquip(shaman, { itemClass: 4, itemSubClass: 6, inventoryType: 14 }, 'off_hand'),
    ).toBe(true);
  });
});

describe('configuration publique (GET /1/game-versions)', () => {
  const versions = listPublicGameVersions();

  it('liste toutes les versions, Retail d’abord', () => {
    expect(versions.map((v) => v.id)).toEqual(GAME_VERSION_IDS);
    expect(versions[0].id).toBe('retail');
  });

  it('n’expose ni namespaces ni types d’objet par emplacement', () => {
    for (const v of versions) {
      expect(v).not.toHaveProperty('blizzard');
      expect(v).not.toHaveProperty('slotInventoryTypes');
      expect(v.rulesets?.some((r) => 'blizzardId' in r) ?? false).toBe(false);
    }
  });

  it('donne au front les emplacements, classes et préfixes d’images de chaque version', () => {
    const forever = versions.find((v) => v.id === 'forever')!;
    expect(forever.extraWeaponSlots).toEqual(['ranged']);
    expect(forever.slots).toContain('ranged');
    expect(forever.renderRegionPrefix).toBe('forever-');
    expect(forever.classes).toHaveLength(9);
    expect(versions[0].extraWeaponSlots).toEqual([]);
  });

  it('est identique au jeu d’essai des tests du front', () => {
    // Le front charge la configuration par l'API ; ses tests lisent ce fichier.
    // Écart : régénérer avec `node src/scripts/gameVersions/writeFrontFixture.js` (server).
    const fixture = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, '../../../../../app/src/config/gameVersions/fixture.json'),
        'utf8',
      ),
    );
    expect(fixture).toEqual(JSON.parse(JSON.stringify(versions)));
  });
});
