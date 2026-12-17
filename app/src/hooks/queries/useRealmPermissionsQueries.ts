import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { realmPermissionsService } from 'services/realmPermissions.service';
import type { ConfigurableRole } from 'types/realmPermissions';

/** Droits de chaque rôle de la guilde (SIMS-150). */
export function useRealmRolePermissions(realmId: number | null | undefined) {
  return useQuery({
    queryKey: ['realm', realmId, 'role-permissions'],
    queryFn: () => realmPermissionsService.get(realmId!),
    enabled: realmId != null,
  });
}

/**
 * Toute la clé `['realm']` est invalidée : les droits de l'utilisateur
 * (`my-permissions`) peuvent changer avec ceux de son rôle.
 */
function useInvalidateRealm() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['realm'] });
}

export function useUpdateRolePermissions() {
  const invalidate = useInvalidateRealm();
  return useMutation({
    mutationFn: ({
      realmId,
      role,
      permissions,
    }: {
      realmId: number;
      role: ConfigurableRole;
      permissions: Record<string, boolean>;
    }) => realmPermissionsService.updateRole(realmId, role, permissions),
    onSuccess: invalidate,
  });
}

export function useResetRolePermissions() {
  const invalidate = useInvalidateRealm();
  return useMutation({
    mutationFn: ({ realmId, role }: { realmId: number; role: ConfigurableRole }) =>
      realmPermissionsService.resetRole(realmId, role),
    onSuccess: invalidate,
  });
}
