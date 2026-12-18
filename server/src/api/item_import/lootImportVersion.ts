/**
 * Import du butin RCLootCouncil selon la version du jeu de la guilde (SIMS-161).
 *
 * L'addon écrit des ids d'objets Blizzard et des joueurs « Nom-Royaume ».
 *   - Retail : l'id Blizzard est l'id interne ; le joueur est reconnu par son
 *     nom et son royaume.
 *   - WoW Forever : les objets sont stockés en `décalage + id Blizzard`
 *     (toInternalItemId) ; un personnage a un prénom et un nom de famille, et
 *     son « royaume » est un ruleset que l'addon ne connaît pas. Le joueur est
 *     reconnu par son prénom (ou « prénom nom ») parmi les personnages actifs de
 *     la guilde. Deux personnages de même prénom : le joueur est signalé comme
 *     ambigu, jamais deviné.
 *
 * Utilisé par l'import de fichier (item_import.service.js) et par le compagnon
 * (sync_loot/usecases/ingestLoot.ts).
 */
import { prisma } from '../../data';
import {
  type GameVersionId,
  resolveGameVersion,
  toInternalItemId,
} from '../../shared/gameVersions';
import { characterKey, parseNameRealm } from '../../shared/utils/importUtils';
import importRepo from './item_import.repository';

type ImportRealm = { id: number; gameVersion?: string | null };

export type PlayerLookup = {
  /** « nom|royaume » en minuscules (characterKey) → id du personnage. */
  lookup: Record<string, number | null>;
  /** Joueurs que plusieurs personnages de la guilde pourraient être. */
  ambiguous: string[];
};

/** Version du jeu d'une guilde (Retail par défaut). */
export function importGameVersion(realm: ImportRealm | null | undefined): GameVersionId {
  return resolveGameVersion(realm?.gameVersion);
}

/**
 * Id d'objet lu dans l'addon → id interne. Accepte un nombre ou un texte qui en
 * contient un (« 279033 », « item:279033:… ») ; null sans chiffre.
 */
export function importedItemId(gameVersion: GameVersionId, raw: unknown): number | null {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw > 0 ? toInternalItemId(gameVersion, raw) : null;
  }
  const match = String(raw).match(/\d+/);
  const id = match ? Number(match[0]) : 0;
  return id > 0 ? toInternalItemId(gameVersion, id) : null;
}

const fold = (text: string) => text.trim().toLocaleLowerCase();

/**
 * Rapproche des joueurs « Nom-Royaume » des personnages d'une guilde Forever,
 * par prénom ou par « prénom nom ». Le royaume écrit par l'addon est ignoré.
 */
export function matchPlayersByName(
  players: string[],
  characters: Array<{ id: number; name: string; surname?: string | null }>,
): PlayerLookup {
  const lookup: Record<string, number | null> = {};
  const ambiguous: string[] = [];
  for (const player of new Set(players.filter(Boolean))) {
    const { name, realm } = parseNameRealm(player);
    const wanted = fold(name);
    const matches = characters.filter(
      (c) => fold(c.name) === wanted || (!!c.surname && fold(`${c.name} ${c.surname}`) === wanted),
    );
    if (matches.length === 1) lookup[characterKey(name, realm)] = matches[0].id;
    else if (matches.length > 1) ambiguous.push(player);
  }
  return { lookup, ambiguous };
}

/** Résout les joueurs d'un import parmi les personnages actifs de la guilde. */
export async function resolveImportPlayers(
  players: string[],
  realm: ImportRealm,
): Promise<PlayerLookup> {
  if (importGameVersion(realm) === 'forever') {
    const characters = await prisma.characters.findMany({
      where: { realmId: realm.id, archived: 0, status: { not: 'pending' } },
      select: { id: true, name: true, surname: true },
    });
    return matchPlayersByName(players, characters);
  }
  const keys = [
    ...new Set(
      players.filter(Boolean).map((player) => {
        const { name, realm: realmName } = parseNameRealm(player);
        return characterKey(name, realmName);
      }),
    ),
  ];
  return { lookup: await importRepo.resolveCharactersByKeys(keys, realm.id), ambiguous: [] };
}
