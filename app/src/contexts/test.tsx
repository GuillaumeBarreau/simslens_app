import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import {
  belongsToRoster,
  concernsRoster,
  filterByRoster,
  readStoredRoster,
  resolveActiveRoster,
  storeRoster,
} from './activeRoster';
import { ActiveRosterProvider, useActiveRoster } from './ActiveRosterContext';
import { DifficultyProvider, useDifficulty } from './DifficultyContext';

const guildRosters = vi.hoisted(() => ({
  data: undefined as
    Array<{ id: number; name: string; position: number; characterCount: number }> | undefined,
}));
vi.mock('hooks/queries/useGuildRosterQueries', () => ({
  useGuildRosters: () => ({ data: guildRosters.data }),
}));

const at = (path: string) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[path]}>
        <DifficultyProvider>{children}</DifficultyProvider>
      </MemoryRouter>
    );
  };

describe('useDifficulty', () => {
  it('lets a Retail guild choose its difficulty, mythic by default', () => {
    const { result } = renderHook(() => useDifficulty(), {
      wrapper: at('/Les%20Eclaireurs/Midnight/wishlist'),
    });
    expect(result.current.difficulty).toBe('mythic');

    act(() => result.current.setDifficulty('heroic'));
    expect(result.current.difficulty).toBe('heroic');
  });

  it('pins a WoW Forever guild to its single difficulty', () => {
    const { result } = renderHook(() => useDifficulty(), {
      wrapper: at('/Les%20Eclaireurs/Forever/wishlist'),
    });
    expect(result.current.difficulty).toBe('normal');

    act(() => result.current.setDifficulty('mythic'));
    expect(result.current.difficulty).toBe('normal');
  });
});

describe('active roster helpers (SIMS-159)', () => {
  beforeEach(() => localStorage.clear());

  it('remembers the roster of each guild', () => {
    storeRoster(3, 7);
    expect(readStoredRoster(3)).toBe(7);
    expect(readStoredRoster(4)).toBeNull();
    storeRoster(3, null);
    expect(readStoredRoster(3)).toBeNull();
  });

  it('ignores a stored value that is not a roster id', () => {
    localStorage.setItem('activeRoster:3', 'abc');
    expect(readStoredRoster(3)).toBeNull();
    expect(readStoredRoster(undefined)).toBeNull();
  });

  it('falls back to the whole guild for a deleted roster, once the rosters are loaded', () => {
    expect(resolveActiveRoster(7, undefined)).toBe(7);
    expect(resolveActiveRoster(7, [{ id: 7 }])).toBe(7);
    expect(resolveActiveRoster(7, [{ id: 8 }])).toBeNull();
    expect(resolveActiveRoster(null, [{ id: 8 }])).toBeNull();
  });

  it('keeps the characters of the active roster only', () => {
    const characters = [
      { id: 1, rosterId: 7 },
      { id: 2, rosterId: null },
      { id: 3, rosterId: 8 },
    ];
    const ids = (list: Array<{ id: number }>) => list.map((c) => c.id);
    expect(ids(filterByRoster(characters, null, (c) => c.rosterId))).toEqual([1, 2, 3]);
    expect(ids(filterByRoster(characters, 7, (c) => c.rosterId))).toEqual([1]);
    expect(belongsToRoster(7, 7)).toBe(true);
    expect(belongsToRoster(7, null)).toBe(false);
    expect(belongsToRoster(null, null)).toBe(true);
  });

  it('shows the nights of the roster and those of the whole guild', () => {
    expect(concernsRoster(7, 7)).toBe(true);
    expect(concernsRoster(7, null)).toBe(true);
    expect(concernsRoster(7, 8)).toBe(false);
    expect(concernsRoster(null, 8)).toBe(true);
  });
});

describe('ActiveRosterProvider', () => {
  const rosters = [
    { id: 7, name: 'Roster 1', position: 0, characterCount: 20 },
    { id: 8, name: 'Roster 2', position: 1, characterCount: 18 },
  ];
  const inGuild = (realmId: number) =>
    function Wrapper({ children }: { children: ReactNode }) {
      return <ActiveRosterProvider realmId={realmId}>{children}</ActiveRosterProvider>;
    };

  beforeEach(() => {
    localStorage.clear();
    guildRosters.data = rosters;
  });

  it('shows the whole guild until a roster is chosen, then remembers it', () => {
    const { result, unmount } = renderHook(() => useActiveRoster(), { wrapper: inGuild(3) });
    expect(result.current.activeRosterId).toBeNull();
    expect(result.current.isInActiveRoster(8)).toBe(true);

    act(() => result.current.setActiveRosterId(8));
    expect(result.current.activeRoster?.name).toBe('Roster 2');
    expect(result.current.isInActiveRoster(7)).toBe(false);
    unmount();

    const { result: again } = renderHook(() => useActiveRoster(), { wrapper: inGuild(3) });
    expect(again.current.activeRosterId).toBe(8);
  });

  it('forgets a roster deleted meanwhile', () => {
    localStorage.setItem('activeRoster:3', '9');
    const { result } = renderHook(() => useActiveRoster(), { wrapper: inGuild(3) });
    expect(result.current.activeRosterId).toBeNull();
  });

  it('filters nothing outside a guild', () => {
    const { result } = renderHook(() => useActiveRoster());
    expect(result.current.rosters).toEqual([]);
    expect(result.current.isInActiveRoster(8)).toBe(true);
  });
});
