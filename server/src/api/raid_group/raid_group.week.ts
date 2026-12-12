/**
 * Semaine de raid : du jour du reset hebdomadaire à la veille du suivant.
 *
 * Les jours sont des dates civiles "YYYY-MM-DD", portées par des `Date` à
 * minuit UTC (colonnes `@db.Date`) : aucun fuseau n'entre dans les calculs.
 */

/** Jour du reset hebdomadaire : mercredi (0 = dimanche), comme le composeur de donjons. */
export const RAID_WEEK_START_DAY = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Marge après la fin de la semaine, pour un officier en retard sur l'UTC. */
const CLOSING_GRACE_DAYS = 1;

/** "YYYY-MM-DD" → minuit UTC ; `null` si la date n'existe pas (30 février). */
export function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || formatDay(date) !== value) return null;
  return date;
}

export function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function isWeekStart(date: Date): boolean {
  return date.getUTCDay() === RAID_WEEK_START_DAY;
}

/** Premier jour de la semaine de raid qui contient `date`. */
export function weekStartOf(date: Date): Date {
  const daysBack = (date.getUTCDay() - RAID_WEEK_START_DAY + 7) % 7;
  return addDays(parseDay(formatDay(date)) as Date, -daysBack);
}

/**
 * Une semaine terminée est une archive : elle reste lisible, plus modifiable.
 */
export function isWeekClosed(weekStart: Date, now: Date = new Date()): boolean {
  return now.getTime() >= addDays(weekStart, 7 + CLOSING_GRACE_DAYS).getTime();
}

/** Décalages horaires extrêmes des fuseaux, en heures (UTC-12 à UTC+14). */
const EARLIEST_ZONE_HOURS = 14;
const LATEST_ZONE_HOURS = 12;

/**
 * Vrai si l'instant tombe dans la semaine pour au moins un fuseau horaire.
 *
 * Une soirée est un instant, une semaine de raid une suite de jours civils :
 * le fuseau de la guilde n'étant pas connu du serveur, une soirée du mardi
 * 23 h 30 à Paris ou du mercredi 0 h 30 n'est pas refusée à tort.
 */
export function isInstantInWeek(instant: Date, weekStart: Date): boolean {
  const earliest = weekStart.getTime() - EARLIEST_ZONE_HOURS * 60 * 60 * 1000;
  const latest = addDays(weekStart, 7).getTime() + LATEST_ZONE_HOURS * 60 * 60 * 1000;
  return instant.getTime() >= earliest && instant.getTime() < latest;
}
