export const CURRENT_SEASON = import.meta.env.VITE_CURRENT_SEASON;
export const WOW_EXTENSION = import.meta.env.VITE_WOW_EXTENSION;
// Extensions et saisons servies dans les URL : registre des versions du jeu
// (config/gameVersions : validExtensions, seasonsOfExtension, defaultSeasonOf).

export const getRoutePrefix = (extension?: string, guild?: string, season?: string) => {
  return `/${guild}/${extension || WOW_EXTENSION}/${season || CURRENT_SEASON}`;
};

/** Assets partagés par toutes les extensions/saisons (public/src/banner, public/src/icons) */
export const DEFAULT_BANNER_PATH = '/src/banner/default.jpg';
export const DEFAULT_ICON_PATH = '/src/icons/default.png';

export const getSeasonPath = (path: string, extension?: string, season?: string) => {
  return `src/Expansions/${extension || WOW_EXTENSION}/${season || CURRENT_SEASON}/${path}`;
};
