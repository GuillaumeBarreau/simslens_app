/**
 * Lie à l'utilisateur un personnage de son compte Battle.net : rattache un
 * personnage connu, ou le crée, dans la guilde enregistrée qui correspond.
 * La version du jeu décide de l'API interrogée (adaptateur de la version) et
 * de l'identité du personnage (royaume + nom, ou nom + nom de famille).
 */

import {
  type AccountCharacter,
  blizzardAdapterOf,
} from '../../../integrations/blizzard/gameVersions';
import {
  classOf,
  type GameVersionId,
  hasFeature,
  isRealmless,
  isRulesetOf,
  resolveGameVersion,
  selectableRegionsOf,
} from '../../../shared/gameVersions';
import { refreshCharacterFromBlizzard } from '../../character/blizzardRefresh';
import { FeatureUnavailableError } from '../../character/character.errors';
import characterRepo from '../../character/character.repository';
import { findCharacterByIdentity, isSameCharacter } from '../../character/characterIdentity';
import inviteRepo from '../../invite/invite.repository';
import realmRepo from '../../realm/realm.repository';
import { CharacterNotOwnedError, CharacterWithoutRealmError } from '../blizzard.errors';
import type { BnetSession, ClaimCharacterInput, ClaimCharacterResult } from '../blizzard.types';

const ADMIN_ROLES = new Set(['admin', 'owner']);

/** Classe du personnage dans la version : par id Blizzard, sinon par nom. */
function classNameOf(gameVersion: GameVersionId, bnetChar: AccountCharacter): string {
  const fromRegistry = classOf(gameVersion, bnetChar.playable_class.id)?.key;
  return fromRegistry ?? bnetChar.playable_class.name.toLowerCase().replace(/\s+/g, '_');
}

interface GuildRealm {
  id: number;
  /** Royaume (Retail) ou ruleset (version sans royaume) de la guilde. */
  server: string;
}

async function findGuildRealm(
  session: BnetSession,
  gameVersion: GameVersionId,
  bnetChar: AccountCharacter,
  region: string,
): Promise<GuildRealm | null> {
  const guildName = await blizzardAdapterOf(gameVersion).findGuildName(session.token, bnetChar);
  if (!guildName) return null;
  const realm = await realmRepo.findRealmByNameAndRegion(guildName, region, gameVersion);
  return realm ? { id: realm.id, server: realm.server } : null;
}

async function isRealmAdmin(realmId: number, userId: string): Promise<boolean> {
  const role = await realmRepo.getRealmUserRole(realmId, userId);
  return role !== null && ADMIN_ROLES.has(role);
}

/** Premier royaume où l'utilisateur est invité, à défaut de guilde. */
async function findGuestRealmId(userId: string): Promise<number | null> {
  const memberships = await inviteRepo.getGuestMembershipsByUserId(userId);
  return memberships[0]?.realmId ?? null;
}

/**
 * Met à jour la fiche depuis l'API Blizzard (spé vide comprise, SIMS-208).
 * Un échec est journalisé sans faire échouer la liaison.
 */
async function refreshQuietly(character: Parameters<typeof refreshCharacterFromBlizzard>[0]) {
  try {
    const found = await refreshCharacterFromBlizzard(character, { withKeyCount: true });
    if (!found)
      console.warn(`Blizzard API returned 404 for ${character.name} (${character.realm})`);
  } catch (err) {
    console.error(
      `Error updating character ${character.id} from Blizzard:`,
      (err as Error).message,
    );
  }
}

/**
 * @throws {FeatureUnavailableError} version sans personnages Battle.net
 * @throws {CharacterNotOwnedError} personnage absent du compte
 * @throws {CharacterWithoutRealmError} ni guilde enregistrée, ni invitation
 */
export async function claimCharacter(
  session: BnetSession,
  input: ClaimCharacterInput,
): Promise<ClaimCharacterResult> {
  const { userId } = session;
  const gameVersion = resolveGameVersion(input.gameVersion);
  if (!hasFeature(gameVersion, 'blizzardCharacterSync')) {
    throw new FeatureUnavailableError('blizzardCharacterSync', gameVersion);
  }
  const region = (input.region || selectableRegionsOf(gameVersion)[0]).toUpperCase();
  const realmless = isRealmless(gameVersion);

  const bnetChars = await blizzardAdapterOf(gameVersion).listAccountCharacters(
    session.token,
    region,
    false,
  );
  const wanted = { name: input.name, surname: input.surname ?? '', realm: input.realm };
  const bnetChar = bnetChars.find((c) =>
    isSameCharacter(gameVersion, { name: c.name, surname: c.surname, realm: c.realm.slug }, wanted),
  );
  if (!bnetChar) throw new CharacterNotOwnedError();

  const className = classNameOf(gameVersion, bnetChar);
  const guildRealm = await findGuildRealm(session, gameVersion, bnetChar, region);
  // Version sans royaume : le personnage joue dans le ruleset de sa guilde, à
  // défaut dans celui que l'écran a lu sur son profil (s'il existe).
  const fallbackRuleset = isRulesetOf(gameVersion, input.realm) ? input.realm : '';
  const realmSlug = realmless ? (guildRealm?.server ?? fallbackRuleset) : bnetChar.realm.slug;
  const identity = { name: bnetChar.name, surname: bnetChar.surname, realm: realmSlug, region };
  const existingChar = await findCharacterByIdentity(gameVersion, identity);

  if (!existingChar) {
    const realmId = guildRealm?.id ?? (await findGuestRealmId(userId));
    if (!realmId || (realmless && !realmSlug)) throw new CharacterWithoutRealmError();

    // Sans spé (null) : posée juste après d'après la spé active Blizzard, sinon
    // par la prochaine synchronisation. Jamais de 'dps' par défaut (SIMS-208).
    const characterId = (await characterRepo.createCharacter({
      gameVersion,
      name: bnetChar.name,
      surname: bnetChar.surname,
      realm: realmSlug,
      class: className,
      region,
      realmId,
      userId,
      ilvl: bnetChar.average_item_level || 0,
      status: (await isRealmAdmin(realmId, userId)) ? 'approved' : 'pending',
      lastModified: new Date(),
    })) as number;

    await refreshQuietly({ id: characterId, gameVersion, ...identity, class: className });
    return { success: true, created: true, realmId, characterId };
  }

  // Personnage déjà connu : rattaché à l'utilisateur et à sa guilde.
  let realmId = guildRealm?.id ?? null;
  let status = realmId && (await isRealmAdmin(realmId, userId)) ? 'approved' : 'pending';

  if (!realmId && !existingChar.realmId) {
    const guestRealmId = await findGuestRealmId(userId);
    if (guestRealmId) {
      realmId = guestRealmId;
      status = 'approved';
    }
  }

  await characterRepo.updateCharacterById(existingChar.id, {
    userId,
    realmId: realmId || existingChar.realmId,
    status,
    class: className,
    lastModified: new Date(),
  });

  await refreshQuietly({ id: existingChar.id, gameVersion, ...identity, class: className });
  return { success: true, updated: true, characterId: existingChar.id };
}
