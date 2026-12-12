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

export function isInWeek(date: Date, weekStart: Date): boolean {
  const offset = Math.round((date.getTime() - weekStart.getTime()) / DAY_MS);
  return offset >= 0 && offset <= 6;
}

/**
 * Une semaine terminée est une archive : elle reste lisible, plus modifiable.
 */
export function isWeekClosed(weekStart: Date, now: Date = new Date()): boolean {
  return now.getTime() >= addDays(weekStart, 7 + CLOSING_GRACE_DAYS).getTime();
}

/** Minutes depuis minuit d'un horaire "HH:MM". */
function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Intervalle d'une session en minutes depuis le début de sa semaine. Une fin
 * antérieure ou égale au début désigne une session qui finit après minuit.
 */
export function sessionInterval(
  weekStart: Date,
  session: { date: Date; startTime: string; endTime: string },
): { start: number; end: number } {
  const dayOffset = Math.round((session.date.getTime() - weekStart.getTime()) / DAY_MS);
  const start = dayOffset * 1440 + toMinutes(session.startTime);
  const rawEnd = dayOffset * 1440 + toMinutes(session.endTime);
  return { start, end: rawEnd > start ? rawEnd : rawEnd + 1440 };
}

export function intervalsOverlap(
  a: { start: number; end: number },
  b: { start: number; end: number },
): boolean {
  return a.start < b.end && b.start < a.end;
}
