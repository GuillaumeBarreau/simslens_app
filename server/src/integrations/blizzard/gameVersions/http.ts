/**
 * Appels HTTP à l'API Blizzard communs aux adaptateurs de version.
 * Locale en_GB : noms de classe et de spé en anglais, comme en base.
 */

import axios from 'axios';

import { fetchFromAPI, regionHost } from '../blizzardToken';

const LOCALE = 'en_GB';

/** Avec le jeton Battle.net de l'utilisateur (compte, personnages du compte). */
export async function getWithUserToken<T>(
  userToken: string,
  apiRegion: string,
  path: string,
  namespace: string,
): Promise<T> {
  const response = await axios.get(`https://${regionHost(apiRegion)}${path}`, {
    headers: { Authorization: `Bearer ${userToken}` },
    params: { namespace, locale: LOCALE },
  });
  return response.data as T;
}

/** Avec le jeton de l'application (données publiques des personnages). */
export async function getWithAppToken<T>(
  apiRegion: string,
  path: string,
  namespace: string,
): Promise<T> {
  return (await fetchFromAPI(
    `https://${regionHost(apiRegion)}${path}`,
    { namespace, locale: LOCALE },
    apiRegion,
  )) as T;
}

/** Traite des éléments par lots, avec une pause entre deux lots (quota de l'API). */
export async function inBatches<T, R>(
  items: T[],
  size: number,
  task: (item: T) => Promise<R>,
  pauseMs = 100,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    results.push(...(await Promise.all(items.slice(i, i + size).map(task))));
    if (i + size < items.length) await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
  return results;
}
