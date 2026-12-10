import { validExtensions } from 'config/gameVersions';
import { WOW_EXTENSION } from 'config/seasonConfig';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function isSameGuild(routeGuild: string, guildName: string): boolean {
  return (
    safeDecode(routeGuild).normalize('NFC').toLocaleLowerCase() ===
    guildName.normalize('NFC').toLocaleLowerCase()
  );
}

/** @param extension extension d'accueil de la version (Retail : celle de la configuration) */
export function realmHomePath(guildName: string, extension: string = WOW_EXTENSION): string {
  return `/${encodeURIComponent(guildName)}/${extension}/my-activity`;
}

export function pathInGuild(
  location: { pathname: string; search?: string; hash?: string },
  guildName: string,
  homeExtension: string = WOW_EXTENSION,
): string {
  const [, ...rest] = location.pathname.split('/').filter(Boolean);

  if (!rest.length || !validExtensions().includes(safeDecode(rest[0]))) {
    return realmHomePath(guildName, homeExtension);
  }

  return `/${encodeURIComponent(guildName)}/${rest.join('/')}${location.search ?? ''}${location.hash ?? ''}`;
}
