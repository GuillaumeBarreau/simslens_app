import createError from 'http-errors';

import { blizzardAdapterOf } from '../../../integrations/blizzard/gameVersions';
import {
  DEFAULT_GAME_VERSION,
  type GameVersionId,
  getGameVersion,
  hasFeature,
  isRulesetOf,
  selectableRegionsOf,
} from '../../../shared/gameVersions';
import blizzardService from '../../blizzard/blizzard.service';
import inviteRepo from '../../invite/invite.repository';
import { assertRealmExists } from '../realm.access';
import { CharacterNotAttachableError } from '../realm.errors';
import realmRepo from '../realm.repository';
import type { CreateRealmInput, CreateRealmResult, RealmEntity } from '../realm.types';

/**
 * Crée un royaume (une guilde) dans une version du jeu.
 *
 * Version avec vérification de guilde (guildValidation, Retail) : vérifie
 * auprès de Blizzard que la guilde existe et que le demandeur en fait partie.
 * Sinon (WoW Forever), le « serveur » est un ruleset (normal, pvp…) vérifié
 * dans le registre des versions, et la guilde est cherchée chez Blizzard par
 * son nom : une guilde inconnue (faute de frappe) ou d'un autre ruleset est
 * refusée, et c'est le nom exact renvoyé par Blizzard qui est enregistré. Les
 * personnages se rattachent à la guilde par ce nom : un nom approchant
 * donnerait une guilde que personne ne peut rejoindre.
 */
export async function createRealm({
  name,
  server,
  region,
  ownerId,
  userToken,
  gameVersion = DEFAULT_GAME_VERSION,
}: CreateRealmInput): Promise<CreateRealmResult> {
  if (!name || !server || !region) {
    throw createError(400, 'Missing required fields: name, server, region');
  }

  if (!selectableRegionsOf(gameVersion).includes(region)) {
    throw createError(400, `Region ${region} is not available in ${gameVersion}`);
  }

  if (hasFeature(gameVersion, 'guildValidation')) {
    if (!userToken) {
      throw createError(401, 'Battle.net authentication required');
    }
    await assertGuildExists(userToken, server, name, region);
    await assertUserBelongsToGuild(userToken, server, name, region);
  } else {
    if (!isRulesetOf(gameVersion, server)) {
      throw createError(400, `Unknown ruleset ${server} for ${gameVersion}`);
    }
    name = await verifiedGuildName(gameVersion, name, server, region);
  }

  const existing = await realmRepo.findRealmByDetails(name, server, region, gameVersion);
  if (existing) {
    throw createError(409, 'Realm already exists');
  }

  if (
    getGameVersion(gameVersion).oneOwnedGuildPerUser &&
    (await realmRepo.findRealmByOwnerId(ownerId, gameVersion))
  ) {
    throw createError(409, 'You already own a guild in this game version');
  }

  let id: number;
  try {
    id = await realmRepo.createRealm({ name, server, region, ownerId, gameVersion });
  } catch (error) {
    // Deux créations simultanées (double clic) : la seconde bute sur l'unicité
    // de la guilde. Même réponse que si elle avait été trouvée juste avant.
    if ((error as { code?: string }).code === 'P2002') {
      throw createError(409, 'Realm already exists');
    }
    throw error;
  }

  return { id, name, server, region, gameVersion };
}

/**
 * Nom exact de la guilde chez Blizzard, pour une version sans royaume.
 * Une version dont l'adaptateur ne sait pas chercher une guilde garde le nom saisi.
 */
async function verifiedGuildName(
  gameVersion: GameVersionId,
  name: string,
  ruleset: string,
  region: string,
): Promise<string> {
  const adapter = blizzardAdapterOf(gameVersion);
  if (!adapter.findGuild) return name;

  let guild;
  try {
    guild = await adapter.findGuild(region, name);
  } catch (error) {
    console.error('Error validating guild existence:', error);
    throw createError(500, 'Failed to validate guild with Blizzard API');
  }
  if (!guild) throw createError(404, 'Guild not found in this game version');
  if (guild.rulesetSlug && guild.rulesetSlug !== ruleset) {
    throw createError(400, `Guild ${guild.name} plays on ruleset ${guild.rulesetSlug}`);
  }
  return guild.name;
}

async function assertGuildExists(
  userToken: string,
  server: string,
  name: string,
  region: string,
): Promise<void> {
  try {
    await blizzardService.validateGuildExists(userToken, server, name, region);
  } catch (error) {
    if ((error as Error).message === 'Guild not found on the specified server') {
      throw createError(404, (error as Error).message);
    }
    console.error('Error validating guild existence:', error);
    throw createError(500, 'Failed to validate guild with Blizzard API');
  }
}

async function assertUserBelongsToGuild(
  userToken: string,
  server: string,
  name: string,
  region: string,
): Promise<void> {
  try {
    const userInGuild = await blizzardService.validateUserInGuild(userToken, server, name, region);
    if (!userInGuild) {
      throw createError(
        403,
        'You must have at least one character in this guild to create a realm',
      );
    }
  } catch (error) {
    if ((error as { status?: number }).status === 403) {
      throw error;
    }
    console.error('Error validating user membership:', error);
    throw createError(500, 'Failed to validate guild membership');
  }
}

export async function listRealms(): Promise<RealmEntity[]> {
  return realmRepo.listAllRealms();
}

export async function getRealm(id: number): Promise<RealmEntity & { characters: unknown[] }> {
  const realm = await assertRealmExists(id);
  const characters = await realmRepo.getRealmCharacters(id);

  return { ...realm, characters };
}

/**
 * Rattache au royaume un personnage qui n'appartient encore à aucun.
 *
 * Dette technique n°20 (SIMS-182) : l'ancien garde portait sur une colonne
 * `realms.ownerId` inexistante et ne rejetait personne. La route exige
 * désormais `checkPermission(EDIT_ROSTER)` sur le royaume, et le repository
 * refuse un personnage déjà rattaché à un autre royaume : sans cela, un
 * responsable aurait fait passer dans sa guilde le personnage d'une autre,
 * et obtenu la main dessus.
 *
 * @throws {CharacterNotAttachableError} personnage absent ou d'un autre royaume
 */
export async function addCharacter(
  realmId: number,
  characterId: number,
): Promise<{ success: true }> {
  await assertRealmExists(realmId);

  const attached = await realmRepo.addCharacterToRealm(characterId, realmId);
  if (attached === 0) throw new CharacterNotAttachableError();

  return { success: true };
}

/**
 * Royaume auquel un membre est rattaché dans une version du jeu, cherché
 * dans cet ordre : en tant que propriétaire, puis comme membre, puis comme
 * invité. Un même compte peut avoir une guilde Retail et une guilde Forever.
 *
 * Renvoie `{ realm: null }` plutôt qu'un 401 pour un visiteur non connecté :
 * l'appel sert à savoir s'il faut proposer la création d'un royaume.
 */
export async function checkUserRealm(
  ownerId?: string,
  gameVersion: GameVersionId = DEFAULT_GAME_VERSION,
): Promise<RealmEntity | { realm: null }> {
  if (!ownerId) return { realm: null };

  const realm =
    (await realmRepo.findRealmByOwnerId(ownerId, gameVersion)) ??
    (await realmRepo.findRealmByMemberUserId(ownerId, gameVersion)) ??
    (await findRealmFromGuestMemberships(ownerId, gameVersion));

  if (!realm) throw createError(404, 'Realm not found for this user');

  return realm;
}

async function findRealmFromGuestMemberships(
  ownerId: string,
  gameVersion: GameVersionId,
): Promise<RealmEntity | null> {
  await warnAboutUnlinkedCharacters(ownerId);

  const memberships = (await inviteRepo.getGuestMembershipsByUserId(ownerId)) as unknown as {
    realm?: RealmEntity | null;
  }[];
  const match = memberships.find(
    (m) => (m.realm?.gameVersion ?? DEFAULT_GAME_VERSION) === gameVersion,
  );

  return match?.realm ?? null;
}

/**
 * Trace de diagnostic : distingue un compte dont aucun personnage n'est
 * revendiqué d'un compte dont les personnages ne sont rattachés à aucun
 * royaume.
 */
async function warnAboutUnlinkedCharacters(ownerId: string): Promise<void> {
  const hasChars = await realmRepo.hasCharacterWithUserId(ownerId);
  if (!hasChars) {
    console.warn(
      `[Realm] User ${ownerId} has no characters with userId set → characters not claimed`,
    );
  } else {
    console.warn(`[Realm] User ${ownerId} has characters but none linked to a realm`);
  }
}
