import {
  formatDay,
  isInstantInWeek,
  isWeekClosed,
  isWeekStart,
  parseDay,
  weekStartOf,
} from '../raid_group.week';

const day = (value: string) => parseDay(value) as Date;

describe('parseDay', () => {
  it('reads a civil day as midnight UTC', () => {
    expect(day('2026-12-16').toISOString()).toBe('2026-12-16T00:00:00.000Z');
    expect(formatDay(day('2026-12-16'))).toBe('2026-12-16');
  });

  it.each(['2026-02-30', '2026-13-01', '16/12/2026', '2026-12-16T00:00:00Z', ''])(
    'refuses %s',
    (value: string) => {
      expect(parseDay(value)).toBeNull();
    },
  );
});

describe('raid week', () => {
  it('starts on the weekly reset, a Wednesday', () => {
    expect(isWeekStart(day('2026-12-16'))).toBe(true);
    expect(isWeekStart(day('2026-12-14'))).toBe(false);
  });

  it.each([
    ['2026-12-16', '2026-12-16'],
    ['2026-12-18', '2026-12-16'],
    ['2026-12-22', '2026-12-16'],
    ['2026-12-15', '2026-12-09'],
    ['2026-12-23', '2026-12-23'],
  ])('puts %s in the week of %s', (date: string, weekStart: string) => {
    expect(formatDay(weekStartOf(day(date)))).toBe(weekStart);
  });

  it('holds an evening for every timezone where it falls in the week', () => {
    const weekStart = day('2026-12-16');
    const at = (instant: string) => isInstantInWeek(new Date(instant), weekStart);

    expect(at('2026-12-16T20:00:00Z')).toBe(true);
    expect(at('2026-12-22T22:00:00Z')).toBe(true);
    // Mardi 15 à 23 h 30 UTC : mercredi 16 à Paris.
    expect(at('2026-12-15T23:30:00Z')).toBe(true);
    // Mercredi 23 à 2 h UTC : mardi 22 à New York.
    expect(at('2026-12-23T02:00:00Z')).toBe(true);
    expect(at('2026-12-14T20:00:00Z')).toBe(false);
    expect(at('2026-12-24T20:00:00Z')).toBe(false);
  });

  it('closes a week one day after its end, and not before', () => {
    const weekStart = day('2026-12-16');
    expect(isWeekClosed(weekStart, new Date('2026-12-22T23:59:00Z'))).toBe(false);
    expect(isWeekClosed(weekStart, new Date('2026-12-23T23:59:00Z'))).toBe(false);
    expect(isWeekClosed(weekStart, new Date('2026-12-24T00:00:00Z'))).toBe(true);
  });

  it('never closes a week that has not started', () => {
    expect(isWeekClosed(day('2026-12-23'), new Date('2026-12-12T10:00:00Z'))).toBe(false);
  });
});
