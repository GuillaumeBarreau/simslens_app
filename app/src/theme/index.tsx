import { MantineProvider, type MantineThemeOverride, mergeThemeOverrides } from '@mantine/core';
import { DEFAULT_GAME_VERSION, type GameVersionId } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from 'react';

import { theme as baseTheme } from './dark';
import { foreverApp, foreverBrand } from './forever';

/**
 * Thème par version du jeu : celui de Retail, et ce que chaque autre version
 * y change (WoW Forever : les couleurs de son logo). Une version absente de
 * cette table garde le thème de Retail.
 */
const THEME_OVERRIDES: Record<GameVersionId, MantineThemeOverride> = {
  forever: { colors: { brand: foreverBrand, app: foreverApp } },
};

export function themeOf(gameVersion: GameVersionId): MantineThemeOverride {
  const override = THEME_OVERRIDES[gameVersion];
  return override ? mergeThemeOverrides(baseTheme, override) : baseTheme;
}

const SetThemeVersionContext = createContext<(gameVersion: GameVersionId) => void>(() => {});

/**
 * MantineProvider de l'application, au thème de la version du jeu affichée.
 * La version se lit dans l'URL, donc sous le routeur : <GameVersionThemeSync>
 * la remonte jusqu'ici.
 */
export function GameVersionThemeProvider({ children }: { children: ReactNode }) {
  const [gameVersion, setGameVersion] = useState<GameVersionId>(DEFAULT_GAME_VERSION);

  return (
    <SetThemeVersionContext.Provider value={setGameVersion}>
      <MantineProvider theme={themeOf(gameVersion)} defaultColorScheme="dark">
        {children}
      </MantineProvider>
    </SetThemeVersionContext.Provider>
  );
}

/**
 * À rendre sous le routeur : applique le thème de la version courante, et la
 * signale à la feuille de style globale (`data-game-version` sur <html>).
 */
export function GameVersionThemeSync() {
  const gameVersion = useGameVersion();
  const setThemeVersion = useContext(SetThemeVersionContext);

  useLayoutEffect(() => {
    setThemeVersion(gameVersion);
    document.documentElement.dataset.gameVersion = gameVersion;
  }, [gameVersion, setThemeVersion]);

  return null;
}
