import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { DifficultyProvider, useDifficulty } from './DifficultyContext';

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
