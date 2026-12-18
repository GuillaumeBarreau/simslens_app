import { useGuildRosters } from 'hooks/queries/useGuildRosterQueries';
import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { GuildRoster } from 'types/guildRoster.types';

import {
  type ActiveRosterId,
  belongsToRoster,
  readStoredRoster,
  resolveActiveRoster,
  storeRoster,
} from './activeRoster';

interface ActiveRosterContextType {
  /** Rosters de la guilde, dans l'ordre d'affichage. */
  rosters: GuildRoster[];
  /** `null` : toute la guilde. */
  activeRosterId: ActiveRosterId;
  activeRoster: GuildRoster | null;
  setActiveRosterId: (rosterId: ActiveRosterId) => void;
  /** Le personnage (par son roster) est-il montré avec le roster actif ? */
  isInActiveRoster: (rosterId: number | null | undefined) => boolean;
}

const ActiveRosterContext = createContext<ActiveRosterContextType | undefined>(undefined);

const NO_ROSTERS: GuildRoster[] = [];

/** Roster choisi dans la navbar : il filtre les écrans de la guilde (SIMS-159). */
export function ActiveRosterProvider({
  realmId,
  children,
}: {
  realmId: number;
  children: ReactNode;
}) {
  const { data: rosters } = useGuildRosters(realmId);
  // Le choix est retenu par guilde : changer de guilde relit le sien.
  const [selection, setSelection] = useState(() => ({
    realmId,
    rosterId: readStoredRoster(realmId),
  }));
  const stored = selection.realmId === realmId ? selection.rosterId : readStoredRoster(realmId);
  const activeRosterId = resolveActiveRoster(stored, rosters);

  const setActiveRosterId = useCallback(
    (rosterId: ActiveRosterId) => {
      storeRoster(realmId, rosterId);
      setSelection({ realmId, rosterId });
    },
    [realmId],
  );

  const value = useMemo<ActiveRosterContextType>(
    () => ({
      rosters: rosters ?? NO_ROSTERS,
      activeRosterId,
      activeRoster: rosters?.find((roster) => roster.id === activeRosterId) ?? null,
      setActiveRosterId,
      isInActiveRoster: (rosterId) => belongsToRoster(activeRosterId, rosterId),
    }),
    [rosters, activeRosterId, setActiveRosterId],
  );

  return <ActiveRosterContext.Provider value={value}>{children}</ActiveRosterContext.Provider>;
}

const OUTSIDE_GUILD: ActiveRosterContextType = {
  rosters: NO_ROSTERS,
  activeRosterId: null,
  activeRoster: null,
  setActiveRosterId: () => {},
  isInActiveRoster: () => true,
};

/** Hors d'une guilde (pages globales), rien n'est filtré. */
export function useActiveRoster(): ActiveRosterContextType {
  return useContext(ActiveRosterContext) ?? OUTSIDE_GUILD;
}
