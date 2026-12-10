/**
 * Revendication d'un personnage avec le code d'invitation de sa guilde, pour
 * les versions qui l'offrent (fonctionnalité inviteCharacterClaim).
 *
 * La voie normale vérifie le compte Battle.net (claimCharacter, module
 * blizzard). WoW Forever garde en plus cette voie-ci : l'API ne publie un
 * personnage qu'à partir du niveau 10, après une déconnexion (voir
 * docs/game-versions/forever.md). Le code d'invitation prouve que l'officier
 * a invité le joueur ; la demande reste « pending » jusqu'à sa validation par un officier
 * (même file que les revendications Retail), sauf pour un responsable.
 *
 * Le joueur devient membre de la guilde par son personnage (getRealmUserRole),
 * pas invité : il accède à sa wishlist.
 */

import createError from 'http-errors';

import { type GameVersionId, hasFeature, resolveGameVersion } from '../../../shared/gameVersions';
import repo from '../character.repository';
import { requireSpecializationInClass, resolveCharacterClass } from '../resolveSpecialization';

export interface ClaimWithInviteInput {
  code: string;
  name: string;
  surname: string;
  class: string;
  specializationId?: number;
}

export interface ClaimWithInviteResult {
  characterId: number;
  realm: { id: number; guildName: string; server: string; region: string; gameVersion: string };
  /** 'pending' : en attente de validation par un officier. */
  status: 'approved' | 'pending';
  created: boolean;
  alreadyLinked: boolean;
}

interface ClaimRepoResult {
  status: string;
  realm?: ClaimWithInviteResult['realm'];
  characterId?: number;
  characterStatus?: string;
  alreadyLinked?: boolean;
}

const REFUSALS: Record<string, [number, string]> = {
  invalid_code: [404, 'Invalid invite code'],
  expired: [410, 'This invite code has expired'],
  max_uses_reached: [410, 'This invite code has already been used'],
  wrong_version: [400, 'This guild uses Battle.net character sync'],
  already_guest: [409, 'You joined this guild as a guest: ask an officer to remove it first'],
  already_claimed: [409, 'This character is already linked to another account'],
  other_realm: [409, 'This character belongs to another guild'],
};

export async function claimCharacterWithInvite(
  input: ClaimWithInviteInput,
  userId: string,
): Promise<ClaimWithInviteResult> {
  const realm = await repo.findRealmByInviteCode(input.code);
  if (!realm) throw createError(404, 'Invalid invite code');

  const gameVersion: GameVersionId = resolveGameVersion(realm.gameVersion);
  // Retail garde la seule revendication vérifiée par Battle.net ; WoW Forever
  // l'offre en plus, pour les personnages que l'API ne publie pas encore.
  if (!hasFeature(gameVersion, 'inviteCharacterClaim')) {
    throw createError(400, 'This guild uses Battle.net character sync');
  }

  const characterClass = await resolveCharacterClass(input.class, gameVersion);
  const specialization =
    input.specializationId !== undefined
      ? requireSpecializationInClass(characterClass, input.specializationId)
      : null;

  const result: ClaimRepoResult = await repo.claimCharacterWithInviteCode({
    code: input.code,
    userId,
    expectedGameVersion: gameVersion,
    character: {
      name: input.name.trim(),
      surname: input.surname.trim(),
      class: characterClass.name,
      spec: specialization?.name ?? null,
      specializationId: specialization?.id ?? null,
    },
  });

  const refusal = REFUSALS[result.status];
  if (refusal) throw createError(refusal[0], refusal[1]);
  if (!result.realm || !result.characterId) throw createError(500, 'Unexpected claim state');

  return {
    characterId: result.characterId,
    realm: {
      id: result.realm.id,
      guildName: result.realm.guildName,
      server: result.realm.server,
      region: result.realm.region,
      gameVersion: result.realm.gameVersion,
    },
    status: result.characterStatus === 'pending' ? 'pending' : 'approved',
    created: result.status === 'created',
    alreadyLinked: !!result.alreadyLinked,
  };
}
