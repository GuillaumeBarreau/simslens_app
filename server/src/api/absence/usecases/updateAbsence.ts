/**
 * Modifie une absence et, si la période change, libère les événements de
 * l'ancienne fenêtre puis repose le statut ABSENT sur ceux de la nouvelle.
 */

import { endOfDay, startOfDay } from '../absence.days';
import { AbsenceNotFoundError, AbsencePeriodInvalidError } from '../absence.errors';
import absenceRepo from '../absence.repository';
import {
  clearAbsentSignups,
  getUserCharactersInRealm,
  markCharactersAbsent,
} from '../absence.signupSync';
import type { AbsenceEntity, AbsenceScope, UpdateAbsenceInput } from '../absence.types';

/**
 * @throws {AbsenceNotFoundError} absence introuvable
 * @throws {AbsencePeriodInvalidError} fin avant le début, une fois la demande
 *   fusionnée avec la période enregistrée
 */
export async function updateAbsence(id: number, data: UpdateAbsenceInput): Promise<AbsenceEntity> {
  const existing = await absenceRepo.findById(id);
  if (!existing) {
    throw new AbsenceNotFoundError();
  }

  const periodChanged = Boolean(data.startDate || data.endDate);
  if (!periodChanged) {
    return absenceRepo.update(id, data);
  }

  // Mêmes bornes qu'à la création : journées entières.
  const startDate = data.startDate ? startOfDay(data.startDate) : existing.startDate;
  const endDate = data.endDate ? endOfDay(data.endDate) : existing.endDate;
  if (endDate.getTime() < startDate.getTime()) {
    throw new AbsencePeriodInvalidError();
  }

  const absence = await absenceRepo.update(id, { ...data, startDate, endDate });

  const characters = await getUserCharactersInRealm(existing.userId, existing.realmId);

  // Les journées quittées redeviennent libres ; celles gardées sont reposées
  // juste après.
  await clearAbsentSignups({
    realmId: existing.realmId,
    startDate: existing.startDate,
    endDate: existing.endDate,
    characters,
    userId: existing.userId,
  });
  await markCharactersAbsent(
    {
      realmId: existing.realmId,
      startDate,
      endDate,
      characters,
      userId: existing.userId,
    },
    data.reason || existing.reason || null,
  );

  return absence;
}

/**
 * Modification restreinte au royaume et au membre appelants.
 * @throws {AbsenceNotFoundError} si l'absence sort de la portée
 */
export async function updateAbsenceForRealm(
  id: number,
  { realmId, userId }: AbsenceScope,
  data: UpdateAbsenceInput,
): Promise<AbsenceEntity> {
  const hasAccess = await absenceRepo.belongsToRealm(id, realmId, userId);
  if (!hasAccess) throw new AbsenceNotFoundError();

  return updateAbsence(id, data);
}
