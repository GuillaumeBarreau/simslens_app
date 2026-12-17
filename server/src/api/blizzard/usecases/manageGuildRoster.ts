import {
  apiRegionOf,
  blizzardNamespace,
  classOf,
  isRealmless,
  resolveGameVersion,
  supportsFeature,
} from '../../../shared/gameVersions';
import { FeatureUnavailableError } from '../../character/character.errors';
import characterRepo from '../../character/character.repository';
import { findCharacterByIdentity } from '../../character/characterIdentity';
import realmRepo from '../../realm/realm.repository';
import { decideMemberImport } from '../blizzard.import';
import blizzardService from '../blizzard.service';
import type { BnetSession, GuildMember, ImportGuildMembersResult } from '../blizzard.types';

type RealmRow = { gameVersion?: string | null; guildName: string; server: string; region: string };

/**
 * Guilde vérifiée par checkPermission, et version qui décide de la forme des
 * requêtes : Retail adresse la guilde par royaume, WoW Forever (sans royaumes)
 * par son seul nom, dans le namespace profile-forever-<région>.
 */
async function rosterScope(realmId: number | undefined) {
  const realm = realmId ? ((await realmRepo.getRealmById(realmId)) as RealmRow | null) : null;
  const gameVersion = resolveGameVersion(realm?.gameVersion);
  if (realm && !supportsFeature(realm, 'guildRoster')) {
    throw new FeatureUnavailableError('import du roster Battle.net', gameVersion);
  }
  const realmless = isRealmless(gameVersion);
  return { realm, gameVersion, realmless };
}

export async function getGuildRoster(
  session: BnetSession,
  realm: string,
  guild: string,
  region = 'eu',
  realmId?: number,
) {
  const scope = await rosterScope(realmId);
  if (!scope.realmless || !scope.realm) {
    return blizzardService.getGuildRoster(session.token, realm, guild, region);
  }
  // Valeurs de la guilde en base, pas celles de la requête.
  const apiRegion = apiRegionOf(scope.gameVersion, scope.realm.region);
  if (!apiRegion)
    throw new FeatureUnavailableError('import du roster Battle.net', scope.gameVersion);
  return blizzardService.getGuildRoster(
    session.token,
    scope.realm.server,
    scope.realm.guildName,
    apiRegion,
    { namespace: blizzardNamespace(scope.gameVersion, 'profile', apiRegion), realmless: true },
  );
}

/**
 * Importe les membres dans le royaume `realmId` (vérifié par checkPermission,
 * jamais lu dans le corps). Un personnage d'une autre guilde n'est jamais
 * déplacé : voir decideMemberImport. Un échec sur un membre n'interrompt pas
 * l'import des autres.
 */
export async function importGuildMembers(
  members: GuildMember[],
  realmId: number,
  region = 'EU',
): Promise<ImportGuildMembersResult> {
  const scope = await rosterScope(realmId);
  const results: ImportGuildMembersResult = { imported: 0, ignored: 0, failed: 0, details: [] };

  for (const member of members) {
    try {
      // WoW Forever : un personnage est identifié par prénom + nom de famille dans
      // le ruleset et la région de la guilde (jamais lus dans le corps).
      const foreverScope = scope.realmless && scope.realm ? scope.realm : null;
      const realmSlug = foreverScope
        ? foreverScope.server
        : typeof member.realm === 'string'
          ? member.realm
          : member.realm.slug;
      // Sans slug, la recherche ignorerait le filtre de royaume : échec explicite.
      if (!realmSlug) throw new Error('realm slug missing');
      if (foreverScope && !member.surname) throw new Error('surname missing');
      // Classe de la version : une classe qui n'y existe pas n'est pas importée.
      const className = classOf(scope.gameVersion, member.classId)?.key;

      const existing = await findCharacterByIdentity(scope.gameVersion, {
        name: member.name,
        surname: member.surname,
        realm: realmSlug,
        region: foreverScope ? foreverScope.region : region,
      });
      const decision = decideMemberImport(existing, realmId);

      if (decision === 'create' && !className) {
        // Classe inconnue : la créer violerait la clé étrangère classes.name.
        results.ignored++;
        results.details.push({
          name: member.name,
          status: 'ignored_unknown_class',
          error: `classe inconnue (classId ${member.classId ?? 'absent'})`,
        });
      } else if (decision === 'create') {
        // Le roster Blizzard ne donne pas la spé : créé sans (null, jamais
        // 'dps'), elle sera posée par la prochaine synchronisation (SIMS-208).
        await characterRepo.createCharacter({
          name: member.name,
          realm: realmSlug,
          class: className,
          spec: null,
          region: foreverScope ? foreverScope.region : region,
          ...(foreverScope ? { gameVersion: scope.gameVersion, surname: member.surname } : {}),
          realmId,
          lastModified: new Date(),
        });
        results.imported++;
        results.details.push({ name: member.name, status: 'created' });
      } else if (decision === 'attach' && existing) {
        // Personnage connu sans guilde, ou retiré du roster : rattaché à celle-ci
        // et désarchivé, sinon il resterait invisible (SIMS-152).
        await characterRepo.updateCharacterById(existing.id, {
          realmId,
          archived: 0,
          archivedAt: null,
        });
        results.imported++;
        results.details.push({ name: member.name, status: 'attached' });
      } else if (decision === 'already_in_guild') {
        results.details.push({ name: member.name, status: 'skipped' });
      } else {
        // appartient à une autre guilde : jamais déplacé
        results.ignored++;
        results.details.push({ name: member.name, status: 'ignored_other_guild' });
      }
    } catch (err) {
      console.error(`Failed to import ${member.name}:`, err);
      results.failed++;
      results.details.push({ name: member.name, status: 'error', error: (err as Error).message });
    }
  }

  return results;
}
