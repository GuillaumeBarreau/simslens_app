import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { raidGroupService } from '../../services/raidGroup.service';
import type {
  AddRaidGroupMemberPayload,
  CopyPreviousRaidWeekPayload,
  CreateRaidGroupPayload,
  PlanRaidGroupSessionPayload,
  RaidGroupRole,
  UpdateRaidGroupPayload,
} from '../../types/raidGroup.types';

const KEY = 'raidGroups';

/** Groupes de raid d'une semaine (`weekStart` = jour du reset), tous raids confondus. */
export function useRaidGroups(realmId: number, weekStart: string) {
  return useQuery({
    queryKey: [KEY, realmId, weekStart],
    queryFn: () => raidGroupService.getWeek(realmId, weekStart),
    enabled: realmId > 0 && !!weekStart,
  });
}

/**
 * Les écrans se rechargent aussi après un échec : un 404 ou un 409 signale un
 * cache périmé (joueur affecté ailleurs, groupe supprimé par un autre officier).
 */
function useRaidGroupMutation<TVariables, TData = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      // Les inscriptions aux soirées suivent la composition des groupes.
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

type GroupRef = { groupId: number; realmId: number };

export function useCreateRaidGroup() {
  return useRaidGroupMutation((payload: CreateRaidGroupPayload) =>
    raidGroupService.create(payload),
  );
}

export function useUpdateRaidGroup() {
  return useRaidGroupMutation(
    ({ groupId, realmId, payload }: GroupRef & { payload: UpdateRaidGroupPayload }) =>
      raidGroupService.update(groupId, realmId, payload),
  );
}

export function useDeleteRaidGroup() {
  return useRaidGroupMutation(({ groupId, realmId }: GroupRef) =>
    raidGroupService.delete(groupId, realmId),
  );
}

export function useAddRaidGroupMember() {
  return useRaidGroupMutation(
    ({ groupId, realmId, payload }: GroupRef & { payload: AddRaidGroupMemberPayload }) =>
      raidGroupService.addMember(groupId, realmId, payload),
  );
}

export function useUpdateRaidGroupMemberRole() {
  return useRaidGroupMutation(
    ({ groupId, realmId, userId, role }: GroupRef & { userId: string; role: RaidGroupRole }) =>
      raidGroupService.updateMemberRole(groupId, realmId, userId, role),
  );
}

export function useRemoveRaidGroupMember() {
  return useRaidGroupMutation(({ groupId, realmId, userId }: GroupRef & { userId: string }) =>
    raidGroupService.removeMember(groupId, realmId, userId),
  );
}

export function useCopyPreviousRaidWeek() {
  return useRaidGroupMutation((payload: CopyPreviousRaidWeekPayload) =>
    raidGroupService.copyPreviousWeek(payload),
  );
}

/** Planifie au calendrier une soirée réservée au groupe. */
export function usePlanRaidGroupSession() {
  return useRaidGroupMutation((payload: PlanRaidGroupSessionPayload) =>
    raidGroupService.planSession(payload),
  );
}

/** Détache une soirée de son groupe : elle reste au calendrier, ouverte à tous. */
export function useUnlinkRaidGroupSession() {
  return useRaidGroupMutation(({ eventId, realmId }: { eventId: number; realmId: number }) =>
    raidGroupService.unlinkSession(eventId, realmId),
  );
}
