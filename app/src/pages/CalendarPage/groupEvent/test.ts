import type { RaidWithDifficulties } from 'types/raid';
import type { RaidGroup, RaidGroupSession } from 'types/raidGroup.types';
import { describe, expect, it } from 'vitest';

import { defaultGroupDifficultyId, defaultGroupEventDay, groupEventDays } from '.';

const WEEK = '2026-12-16';

function session(date: string, id = 1): RaidGroupSession {
  return {
    id,
    title: 'Soirée',
    date,
    startTime: '20:00',
    endTime: '23:00',
    absentUserIds: [],
    responses: [],
  };
}

function group(overrides: Partial<RaidGroup> = {}): RaidGroup {
  return {
    id: 1,
    realmId: 3,
    raidId: 10,
    weekStart: WEEK,
    weekEnd: '2026-12-22',
    closed: false,
    name: 'Groupe 1',
    note: null,
    raid: { id: 10, name: 'Raid A', maxPlayers: 40, image_button_small: null },
    members: [],
    sessions: [],
    ...overrides,
  };
}

describe('groupEventDays', () => {
  it('offers the seven days of a week to come', () => {
    expect(groupEventDays(group(), '2026-12-12')).toEqual([
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ]);
  });

  it('drops the days already gone of the current week', () => {
    expect(groupEventDays(group(), '2026-12-20')).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ]);
  });

  it('keeps the whole week once it is over, rather than nothing', () => {
    expect(groupEventDays(group(), '2027-01-05')).toHaveLength(7);
  });
});

describe('defaultGroupEventDay', () => {
  it('starts on the first day of the week when nothing is planned', () => {
    expect(defaultGroupEventDay(group(), '2026-12-12')).toBe(WEEK);
  });

  it('skips the days that already have a raid night', () => {
    const planned = group({ sessions: [session(WEEK), session('2026-12-17', 2)] });
    expect(defaultGroupEventDay(planned, '2026-12-12')).toBe('2026-12-18');
  });

  it('starts today when the week has begun', () => {
    expect(defaultGroupEventDay(group(), '2026-12-19')).toBe('2026-12-19');
  });

  it('falls back to the first day to come when every day is taken', () => {
    const full = group({
      sessions: ['2026-12-21', '2026-12-22'].map((date, index) => session(date, index + 1)),
    });
    expect(defaultGroupEventDay(full, '2026-12-21')).toBe('2026-12-21');
  });
});

describe('defaultGroupDifficultyId', () => {
  const raids = [
    { id: 10, name: 'Raid A', raid_difficulties: [{ id: 41 }, { id: 42 }] },
    { id: 11, name: 'Raid B', raid_difficulties: [] },
  ] as unknown as RaidWithDifficulties[];

  it("picks the first difficulty of the group's raid", () => {
    expect(defaultGroupDifficultyId(group(), raids)).toBe('41');
  });

  it('picks nothing while the raid or its difficulties are unknown', () => {
    expect(defaultGroupDifficultyId(group({ raidId: 11 }), raids)).toBe('');
    expect(defaultGroupDifficultyId(group({ raidId: 99 }), raids)).toBe('');
    expect(defaultGroupDifficultyId(group(), [])).toBe('');
  });
});
