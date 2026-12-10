import { getGameVersion, hasDifficultyChoice } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import React, { createContext, ReactNode, useContext, useState } from 'react';

export type Difficulty = 'normal' | 'heroic' | 'mythic';

interface DifficultyContextType {
  difficulty: Difficulty;
  setDifficulty: (difficulty: Difficulty) => void;
}

const DifficultyContext = createContext<DifficultyContextType | undefined>(undefined);

export const useDifficulty = () => {
  const context = useContext(DifficultyContext);
  if (context === undefined) {
    throw new Error('useDifficulty must be used within a DifficultyProvider');
  }
  // Version à difficulté unique (WoW Forever) : la sienne, sans choix possible.
  const gameVersion = useGameVersion();
  if (!hasDifficultyChoice(gameVersion)) {
    const [only] = getGameVersion(gameVersion).difficulties;
    return { difficulty: only as Difficulty, setDifficulty: ignoreDifficultyChange };
  }
  return context;
};

const ignoreDifficultyChange = () => {};

interface DifficultyProviderProps {
  children: ReactNode;
}

export const DifficultyProvider: React.FC<DifficultyProviderProps> = ({ children }) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('mythic');

  return (
    <DifficultyContext.Provider value={{ difficulty, setDifficulty }}>
      {children}
    </DifficultyContext.Provider>
  );
};
