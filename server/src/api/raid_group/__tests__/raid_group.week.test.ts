import {
  formatDay,
  intervalsOverlap,
  isInWeek,
  isWeekClosed,
  isWeekStart,
  parseDay,
  sessionInterval,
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

  it('covers seven days, from the reset to the eve of the next one', () => {
    const weekStart = day('2026-12-16');
    expect(isInWeek(day('2026-12-16'), weekStart)).toBe(true);
    expect(isInWeek(day('2026-12-22'), weekStart)).toBe(true);
    expect(isInWeek(day('2026-12-15'), weekStart)).toBe(false);
    expect(isInWeek(day('2026-12-23'), weekStart)).toBe(false);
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

describe('sessionInterval', () => {
  const weekStart = day('2026-12-16');
  const session = (date: string, startTime: string, endTime: string) =>
    sessionInterval(weekStart, { date: day(date), startTime, endTime });

  it('places a session in minutes from the start of the week', () => {
    expect(session('2026-12-16', '20:00', '23:00')).toEqual({ start: 1200, end: 1380 });
    expect(session('2026-12-17', '20:00', '23:00')).toEqual({ start: 2640, end: 2820 });
  });

  it('reads an end before the start as a session ending after midnight', () => {
    expect(session('2026-12-16', '21:00', '00:30')).toEqual({ start: 1260, end: 1470 });
  });

  it('detects overlapping sessions, including across midnight', () => {
    expect(
      intervalsOverlap(
        session('2026-12-16', '20:00', '23:00'),
        session('2026-12-16', '22:00', '23:30'),
      ),
    ).toBe(true);
    expect(
      intervalsOverlap(
        session('2026-12-16', '21:00', '01:00'),
        session('2026-12-17', '00:30', '02:00'),
      ),
    ).toBe(true);
  });

  it('accepts back-to-back sessions and the same slot on another day', () => {
    expect(
      intervalsOverlap(
        session('2026-12-16', '18:00', '20:00'),
        session('2026-12-16', '20:00', '23:00'),
      ),
    ).toBe(false);
    expect(
      intervalsOverlap(
        session('2026-12-16', '20:00', '23:00'),
        session('2026-12-18', '20:00', '23:00'),
      ),
    ).toBe(false);
  });
});
