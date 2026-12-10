import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import type { GameVersionId } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import { apiClient } from 'services/api.client';
import { realmService } from 'services/realm.service';
import type { Realm } from 'types/realm';

/**
 * Guilde de l'utilisateur dans la version du jeu affichée (useGameVersion) :
 * un compte peut avoir une guilde Retail et une guilde WoW Forever.
 */
export function useUserRealm(
  ownerId?: string | null,
  options?: Omit<UseQueryOptions<Realm | null>, 'queryKey' | 'queryFn'>,
) {
  const gameVersion = useGameVersion();
  return useQuery<Realm | null>({
    queryKey: ['realm', 'check', ownerId, gameVersion],
    queryFn: async () => {
      if (!ownerId) return null;
      return realmService.checkUserRealm(gameVersion);
    },
    retry: false,
    enabled: Boolean(ownerId) && options?.enabled !== false,
    ...options,
  });
}

export function useMyRealmPermissions(realmId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ['realm', realmId, 'permissions'],
    queryFn: () => realmService.getMyPermissions(realmId!),
    enabled: enabled && realmId !== undefined,
    retry: false,
  });
}

/** Régions et serveurs de la version affichée (royaumes Retail, rulesets Forever). */
/** Régions et royaumes (Retail) ou rulesets (Forever) ; version de la route par défaut. */
export function useRegions(versionOverride?: GameVersionId) {
  const routeVersion = useGameVersion();
  const gameVersion = versionOverride ?? routeVersion;
  return useQuery({
    queryKey: ['regions', gameVersion],
    queryFn: async () => {
      const { data } = await apiClient.get('/1/regions', { params: { gameVersion } });
      return data;
    },
  });
}
