import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from '@tanstack/react-query';
import type { GameVersionId } from 'config/gameVersions';
import { useGameVersion } from 'hooks/useGameVersion';
import { apiClient } from 'services/api.client';
import { realmService, type RealmSettings } from 'services/realm.service';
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

/** Guilde et ses réglages (SIMS-149). */
export function useRealm(realmId: number | null | undefined) {
  return useQuery({
    queryKey: ['realm', realmId, 'details'],
    queryFn: () => realmService.getRealm(realmId!),
    enabled: realmId != null,
  });
}

/**
 * Réglages d'une guilde (SIMS-149). Invalide toute la clé `['realm']` : la
 * wishlist lit son verrou dans la guilde de l'utilisateur (`useUserRealm`).
 */
export function useUpdateRealmSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ realmId, settings }: { realmId: number; settings: RealmSettings }) =>
      realmService.updateSettings(realmId, settings),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['realm'] }),
  });
}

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
