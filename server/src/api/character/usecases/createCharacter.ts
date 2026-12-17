import {
  blizzardAdapterOf,
  type CharacterRef,
  type CharacterSnapshot,
} from '../../../integrations/blizzard/gameVersions';
import {
  type GameVersionId,
  hasFeature,
  isRealmless,
  resolveGameVersion,
} from '../../../shared/gameVersions';
import { CharacterAlreadyExistsError, CharacterValidationError } from '../character.errors';
import repo from '../character.repository';
import type { CharacterOutput, CreateCharacterInput } from '../character.types';
import { findCharacterByIdentity, type KnownCharacter } from '../characterIdentity';
import { requireSpecializationInClass, resolveCharacterClass } from '../resolveSpecialization';

interface CharacterScope {
  gameVersion: GameVersionId;
  realm: string;
  region: string;
  /**
   * Guilde où ranger le personnage. Version sans royaume : la guilde vérifiée.
   * Retail : null, comportement historique inchangé (le personnage rejoint la
   * guilde quand son joueur le revendique).
   */
  realmId: number | null;
}

/**
 * Version du jeu, serveur et région du personnage. La version vient toujours
 * de la guilde contrôlée par checkPermission, jamais du client. Dans une
 * version sans royaume (WoW Forever), le « serveur » est le ruleset de la
 * guilde et la région la sienne : tous ses membres jouent sur le même
 * méga-royaume.
 */
async function resolveScope(
  input: CreateCharacterInput,
  realmId?: number,
): Promise<CharacterScope> {
  const realm = realmId ? await repo.getRealmScope(realmId) : null;
  const gameVersion = resolveGameVersion(realm?.gameVersion);
  if (isRealmless(gameVersion) && realm && realmId) {
    return { gameVersion, realm: realm.server, region: realm.region, realmId };
  }
  return {
    gameVersion,
    realm: input.realm,
    region: (input.region || 'EU').toUpperCase(),
    realmId: null,
  };
}

/**
 * Un personnage déjà connu peut revenir dans cette guilde s'il n'a pas de
 * guilde, ou s'il en a été retiré (archivé). La suppression d'un personnage du
 * roster ne fait que l'archiver : sans cela, il ne pouvait plus y être ajouté
 * (SIMS-152). Un personnage actif, ici ou ailleurs, n'est jamais déplacé.
 */
function canRejoinGuild(existing: KnownCharacter, realmId: number): boolean {
  if (existing.realmId === null) return true;
  return Number(existing.realmId) === Number(realmId) && Boolean(existing.archived);
}

/**
 * @param realmId guilde contrôlée par checkPermission (donne la version du jeu)
 * @throws {UnknownCharacterClassError} classe inconnue, ou absente de la version
 * @throws {InvalidSpecializationError} spé (nom ou id) hors de la classe
 * @throws {CharacterAlreadyExistsError} nom déjà pris sur ce serveur, par un
 *   personnage actif (un personnage archivé ou sans guilde est restauré)
 */
export async function createCharacter(
  input: CreateCharacterInput,
  realmId?: number,
): Promise<CharacterOutput> {
  if (!input.name || !input.class || !input.realm) {
    throw new CharacterValidationError('name, class, realm et spec sont obligatoires', [
      'name, class, realm et spec sont obligatoires',
    ]);
  }

  if (input.name.length < 2) {
    throw new CharacterValidationError('Le nom doit contenir au moins 2 caractères', [
      'Le nom doit contenir au moins 2 caractères',
    ]);
  }

  const scope = await resolveScope(input, realmId);
  const realmless = isRealmless(scope.gameVersion);
  const surname = realmless ? (input.surname ?? '').trim() : '';

  // Classe et spé avant l'appel Blizzard : une saisie incohérente est refusée
  // tout de suite (SIMS-213). Les spés sont celles de la version du jeu.
  const characterClass = await resolveCharacterClass(input.class, scope.gameVersion);
  const specRequest = input.specializationId ?? input.spec;
  const specialization =
    specRequest !== undefined && specRequest !== null && specRequest !== ''
      ? requireSpecializationInClass(characterClass, specRequest)
      : null;

  const existing = await findCharacterByIdentity(scope.gameVersion, {
    name: input.name,
    surname,
    realm: scope.realm,
    region: scope.region,
  });
  const displayName = surname ? `${input.name} ${surname}` : input.name;
  if (existing) {
    if (!realmId || !canRejoinGuild(existing, realmId)) {
      throw new CharacterAlreadyExistsError(displayName, scope.realm);
    }
    // Restauré avec la saisie de l'officier : classe et spé écrites ensemble,
    // comme à la création.
    await repo.updateCharacterById(existing.id, {
      realmId,
      archived: 0,
      archivedAt: null,
      class: characterClass.name,
      spec: specialization?.name ?? null,
      specializationId: specialization?.id ?? null,
      ...(input.discordTag ? { discordTag: input.discordTag } : {}),
    });
    const restored = await repo.findCharacterById(existing.id);
    return {
      ...restored,
      message: `${displayName} a été réintégré au roster`,
    } as CharacterOutput;
  }
  const snapshot = hasFeature(scope.gameVersion, 'blizzardCharacterSync')
    ? await fetchSnapshot(scope.gameVersion, {
        name: input.name,
        surname,
        realm: scope.realm,
        region: scope.region,
      })
    : null;

  const payload = {
    gameVersion: scope.gameVersion,
    name: input.name,
    surname,
    class: characterClass.name,
    realm: scope.realm,
    // spec et specializationId écrits ensemble, null sans spé
    spec: specialization?.name ?? null,
    specializationId: specialization?.id ?? null,
    region: scope.region,
    thumbnail: snapshot?.thumbnail || null,
    lastModified: Date.now(),
    currentPeriodKeyCount: snapshot?.mythicPlus?.currentPeriodKeyCount || 0,
    ilvl: snapshot?.ilvl || 0,
    score: snapshot?.mythicPlus?.score || 0,
    ManaforgeBuff: String(snapshot?.mythicPlus?.ManaforgeBuff || 0),
    discordTag: input.discordTag || '',
  };

  const id = await repo.createCharacter(
    scope.realmId ? { ...payload, realmId: scope.realmId } : payload,
  );

  return {
    id,
    ...payload,
    archived: 0,
    archivedAt: null,
    realmId: scope.realmId,
    userId: null,
    status: 'approved',
    lastModified: new Date(payload.lastModified),
    message: `${input.name} a été ajouté au roster`,
  } as CharacterOutput;
}

/**
 * Fiche Blizzard du personnage, lue par l'adaptateur de la version. Un
 * personnage inconnu de Blizzard (404) est créé avec les valeurs par défaut ;
 * toute autre erreur de l'API fait échouer la création.
 */
async function fetchSnapshot(
  gameVersion: GameVersionId,
  character: CharacterRef,
): Promise<CharacterSnapshot | null> {
  try {
    return await blizzardAdapterOf(gameVersion).fetchCharacterSnapshot(character);
  } catch (apiErr: unknown) {
    const err = apiErr as { response?: { status?: number }; message?: string };
    if (err?.response?.status === 404) {
      console.warn(
        `Blizzard API returned 404 for ${character.name} (${character.realm}) - using defaults`,
      );
      return null;
    }
    console.error(`Blizzard API error for ${character.name} (${character.realm}):`, err?.message);
    throw apiErr;
  }
}
