/**
 * Règles des événements qui ne dépendent ni de la base ni de Discord.
 */

import { AppError } from '../../shared/errors/AppError';

interface EventTimes {
  startTime?: Date | string | null;
  endTime?: Date | string | null;
}

/**
 * La modification garde une fin postérieure au début, une fois fusionnée avec
 * les horaires enregistrés : un seul des deux peut être envoyé.
 *
 * @throws {AppError} 400 `invalid_event_times`
 */
export function assertEventTimes(changes: EventTimes, current: EventTimes | null): void {
  if (!changes.startTime && !changes.endTime) return;

  const start = changes.startTime ?? current?.startTime;
  const end = changes.endTime ?? current?.endTime;
  if (!start || !end) return;

  if (new Date(end).getTime() < new Date(start).getTime()) {
    throw new AppError('endTime must be on or after startTime', 400, {
      code: 'invalid_event_times',
    });
  }
}

/**
 * Le client renvoie tout le formulaire : une heure de début identique à
 * l'enregistrée n'est pas un déplacement de la soirée.
 */
export function isStartTimeChange(
  requested: Date | string | null | undefined,
  current: Date | string | null | undefined,
): boolean {
  if (!requested) return false;
  if (!current) return true;
  return new Date(requested).getTime() !== new Date(current).getTime();
}

interface RosterCharacter {
  id: number;
  name: string | null;
  userId: string | null;
}

/**
 * Un personnage par compte : le premier de la liste (le plus ancien quand elle
 * est triée par identifiant). Un personnage sans compte est gardé tel quel.
 */
export function onePerAccount<T extends RosterCharacter>(characters: T[]): T[] {
  const seen = new Set<string>();
  return characters.filter((character) => {
    if (!character.userId) return true;
    const userId = String(character.userId);
    if (seen.has(userId)) return false;
    seen.add(userId);
    return true;
  });
}

/**
 * Lien vers le salon du raid. Sans serveur Discord connu, aucun lien : mieux
 * vaut pas de lien qu'un lien qui ne mène nulle part.
 */
export function discordChannelLink(
  discordGuildId: string | null | undefined,
  channelId: string | null | undefined,
): string | null {
  if (!discordGuildId || !channelId) return null;
  return `https://discord.com/channels/${discordGuildId}/${channelId}`;
}

interface RosterScopedEvent {
  realmId: number;
  rosterId?: number | null;
}

/**
 * Personnages attendus à une soirée (filtre Prisma sur `characters`) : actifs,
 * validés, et du roster de la soirée quand elle en a un (SIMS-159). Sert au
 * « sans réponse », aux rappels, aux absences et à l'inscription par défaut.
 */
export function expectedCharactersWhere(event: RosterScopedEvent) {
  return {
    realmId: event.realmId,
    archived: 0,
    status: { not: 'pending' },
    ...(event.rosterId ? { rosterId: event.rosterId } : {}),
  };
}

/** Personnages attendus qui n'ont pas répondu à la soirée. */
export function unansweredCharacters<T extends { id: number }>(
  characters: T[],
  signedUpCharacterIds: Set<number>,
): T[] {
  return characters.filter((character) => !signedUpCharacterIds.has(character.id));
}
