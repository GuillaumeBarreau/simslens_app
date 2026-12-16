import { CURRENT_SEASON, WOW_EXTENSION } from '../seasonConfig';
import {
  characterRenderUrl,
  charactersOfVersion,
  classesOf,
  classOf,
  decodeItemId,
  defaultSeasonOf,
  extensionsOf,
  type GameVersionDefinition,
  gameVersionOfExtension,
  getGameVersion,
  getStoredGameVersion,
  hasDifficultyChoice,
  hasFeature,
  homeExtensionOf,
  isGameVersion,
  isRealmless,
  listGameVersions,
  registerGameVersions,
  seasonsOfExtension,
  storeGameVersion,
  validExtensions,
} from '.';
import fixture from './fixture.json';

// .vitest/setup enregistre fixture.json : la configuration que sert
// GET /1/game-versions, générée depuis le registre serveur.

describe('game version registry', () => {
  it('offers a difficulty choice in Retail only: WoW Forever has a single difficulty', () => {
    expect(hasDifficultyChoice('retail')).toBe(true);
    expect(hasDifficultyChoice('forever')).toBe(false);
    expect(getGameVersion('forever').difficulties).toEqual(['normal']);
  });

  it('serves the versions loaded from the API, Retail first', () => {
    expect(listGameVersions().map((v) => v.id)).toEqual(['retail', 'forever']);
    expect(getGameVersion('forever').label).toBe('WoW Forever');
    expect(getGameVersion('classic').id).toBe('retail');
  });

  it('refuses a configuration without Retail', () => {
    const [, forever] = fixture as GameVersionDefinition[];
    expect(() => registerGameVersions([forever])).toThrow();
    expect(isGameVersion('forever')).toBe(true);
  });

  it('recognises the supported versions only', () => {
    expect(isGameVersion('retail')).toBe(true);
    expect(isGameVersion('forever')).toBe(true);
    expect(isGameVersion('classic')).toBe(false);
    expect(isGameVersion('toString')).toBe(false);
    expect(isGameVersion(undefined)).toBe(false);
  });

  it('reads the version from the URL extension', () => {
    expect(gameVersionOfExtension('Forever')).toBe('forever');
    expect(gameVersionOfExtension('Midnight')).toBe('retail');
    expect(gameVersionOfExtension('The-War-Within')).toBe('retail');
    expect(gameVersionOfExtension(undefined)).toBe('retail');
    expect(gameVersionOfExtension('forever')).toBe('retail');
  });

  it('lists extensions and seasons from the version scopes', () => {
    expect(extensionsOf('retail')).toEqual(['The-War-Within', 'Midnight']);
    expect(extensionsOf('forever')).toEqual(['Forever']);
    expect(validExtensions()).toEqual(['The-War-Within', 'Midnight', 'Forever']);
    expect(seasonsOfExtension('Midnight')).toEqual(['season-02', 'season-01']);
    expect(seasonsOfExtension('Forever')).toEqual(['progression']);
    expect(seasonsOfExtension('Classic')).toEqual([]);
    expect(defaultSeasonOf('Forever')).toBe('progression');
    expect(defaultSeasonOf('Classic')).toBe(CURRENT_SEASON);
  });

  it('sends each version to its home extension', () => {
    expect(homeExtensionOf('forever')).toBe('Forever');
    expect(homeExtensionOf('retail')).toBe(WOW_EXTENSION);
  });

  it('reads the features of each version', () => {
    for (const feature of Object.keys(getGameVersion('retail').features)) {
      // Propres à Forever : revendication par invitation, équipement hors raid.
      const expected = !['inviteCharacterClaim', 'gearSources'].includes(feature);
      expect(hasFeature('retail', feature as never)).toBe(expected);
    }
    expect(hasFeature('forever', 'blizzardCharacterSync')).toBe(true);
    expect(hasFeature('forever', 'inviteCharacterClaim')).toBe(true);
    expect(hasFeature('forever', 'gearSources')).toBe(true);
    expect(hasFeature('forever', 'droptimizer')).toBe(false);
    expect(hasFeature('forever', 'mythicPlus')).toBe(false);
  });

  it('knows which versions are realmless', () => {
    expect(isRealmless('retail')).toBe(false);
    expect(isRealmless('forever')).toBe(true);
  });

  it('lists the playable classes of each version', () => {
    expect(classesOf('forever').map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 7, 8, 9, 11]);
    expect(classOf('forever', 'death_knight')).toBeNull();
    expect(classOf('forever', 6)).toBeNull();
    expect(classOf('retail', 'death_knight')?.id).toBe(6);
    expect(classOf('forever', 11)?.key).toBe('druid');
    expect(classOf('forever', null)).toBeNull();
  });

  it('decodes the reserved item id range', () => {
    expect(decodeItemId(212_405)).toEqual({ gameVersion: 'retail', blizzardId: 212_405 });
    expect(decodeItemId(1_000_255_811)).toEqual({ gameVersion: 'forever', blizzardId: 255_811 });
    expect(decodeItemId(1_000_000_000)).toEqual({ gameVersion: 'forever', blizzardId: 0 });
  });

  it('builds character render URLs on the host of each version', () => {
    expect(characterRenderUrl('1/2/3-avatar.jpg', 'EU', 'avatar', 'retail')).toBe(
      'https://render.worldofwarcraft.com/eu/character/1/2/3-avatar.jpg',
    );
    expect(characterRenderUrl('6841/254/423166-avatar.jpg', 'eu', 'avatar', 'forever')).toBe(
      'https://render.worldofwarcraft.com/forever-eu/character/6841/254/423166-avatar.jpg',
    );
    expect(characterRenderUrl('6841/254/423166-avatar.jpg', 'EU', 'main-raw', 'forever')).toBe(
      'https://render.worldofwarcraft.com/forever-eu/character/6841/254/423166-main-raw.png',
    );
    expect(characterRenderUrl('a-avatar.jpg', null, 'avatar', null)).toBe(
      'https://render.worldofwarcraft.com/eu/character/a-avatar.jpg',
    );
  });

  it('filters characters by version, legacy characters being Retail', () => {
    const characters = [
      { id: 1, gameVersion: 'retail' },
      { id: 2, gameVersion: 'forever' },
      { id: 3 },
      { id: 4, gameVersion: null },
    ];
    expect(charactersOfVersion(characters, 'retail').map((c) => c.id)).toEqual([1, 3, 4]);
    expect(charactersOfVersion(characters, 'forever').map((c) => c.id)).toEqual([2]);
    expect(charactersOfVersion(undefined, 'forever')).toEqual([]);
  });

  it('remembers the last chosen version and ignores unknown values', () => {
    localStorage.removeItem('simslens_game_version');
    expect(getStoredGameVersion()).toBe('retail');
    storeGameVersion('forever');
    expect(getStoredGameVersion()).toBe('forever');
    localStorage.setItem('simslens_game_version', 'classic');
    expect(getStoredGameVersion()).toBe('retail');
    localStorage.removeItem('simslens_game_version');
  });
});
