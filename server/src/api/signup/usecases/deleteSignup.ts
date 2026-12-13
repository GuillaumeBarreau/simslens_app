import eventRepository from '../../event/event.repository';
import eventService from '../../event/event.service';
import { resolveActingRole, type SignupActor } from '../signup.actingRole';
import { EventNotAccessibleError, SignupNotFoundError } from '../signup.errors';
import { assertSignupNotLocked } from '../signup.lock';
import signupRepository from '../signup.repository';
import type { SignupEntity } from '../signup.types';

export async function deleteSignup(
  eventId: number,
  characterId: number,
  realmId: number,
  actor: SignupActor,
): Promise<SignupEntity> {
  const actingRole = await resolveActingRole(actor, realmId);

  const hasAccess = await eventRepository.belongsToRealm(eventId, realmId);
  if (!hasAccess) {
    throw new EventNotAccessibleError();
  }

  await assertSignupNotLocked(eventId, actingRole);

  // Déjà désinscrit (double clic, retrait par la composition du groupe) : 404, pas
  // l'erreur Prisma « enregistrement introuvable » rendue en 500.
  const existing = await signupRepository.findByEventAndCharacter(eventId, characterId);
  if (!existing) {
    throw new SignupNotFoundError();
  }

  const result = await signupRepository.remove(eventId, characterId);

  eventService
    .syncRosterToDiscord(eventId)
    .catch((err: Error) =>
      console.error('[Signup Service] Failed to sync roster to Discord after delete:', err.message),
    );

  return result;
}
