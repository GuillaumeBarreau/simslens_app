import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { guildRosterService } from '../../services/guildRoster.service';
import type { AssignCharactersPayload } from '../../types/guildRoster.types';

const KEY = 'guildRosters';

/** Rosters de la guilde, dans l'ordre d'affichage (SIMS-159). */
export function useGuildRosters(realmId: number | undefined) {
  return useQuery({
    queryKey: [KEY, realmId],
    queryFn: () => guildRosterService.list(realmId as number),
    enabled: !!realmId,
  });
}

/**
 * Un changement de roster se recharge aussi après un échec (nom pris, roster
 * supprimé par un autre officier) : le cache était périmé.
 */
function useGuildRosterMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  { affectsCharacters = false }: { affectsCharacters?: boolean } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      if (!affectsCharacters) return;
      // Les listes de personnages portent leur roster : elles filtrent l'affichage.
      // Une soirée de roster attend ses personnages ; supprimer le roster l'ouvre à tous.
      queryClient.invalidateQueries({ queryKey: ['characters'] });
      queryClient.invalidateQueries({ queryKey: ['roster'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useCreateGuildRoster() {
  return useGuildRosterMutation(({ realmId, name }: { realmId: number; name: string }) =>
    guildRosterService.create(realmId, name),
  );
}

export function useRenameGuildRoster() {
  return useGuildRosterMutation(
    ({ id, realmId, name }: { id: number; realmId: number; name: string }) =>
      guildRosterService.rename(id, realmId, name),
  );
}

export function useDeleteGuildRoster() {
  return useGuildRosterMutation(
    ({ id, realmId }: { id: number; realmId: number }) => guildRosterService.remove(id, realmId),
    { affectsCharacters: true },
  );
}

export function useReorderGuildRosters() {
  return useGuildRosterMutation(
    ({ realmId, rosterIds }: { realmId: number; rosterIds: number[] }) =>
      guildRosterService.reorder(realmId, rosterIds),
  );
}

export function useAssignCharactersToRoster() {
  return useGuildRosterMutation(
    (payload: AssignCharactersPayload) => guildRosterService.assign(payload),
    { affectsCharacters: true },
  );
}
