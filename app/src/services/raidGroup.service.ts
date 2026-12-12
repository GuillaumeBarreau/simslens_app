import dayjs from 'dayjs';

import type {
  AddRaidGroupMemberPayload,
  CopyPreviousRaidWeekPayload,
  CreateRaidGroupPayload,
  PlanRaidGroupSessionPayload,
  RaidGroup,
  RaidGroupDto,
  RaidGroupRole,
  UpdateRaidGroupPayload,
} from '../types/raidGroup.types';
import { apiClient } from './api.client';
import { eventService } from './event.service';

const BASE = '/1/raid-groups';

/**
 * Ramène les soirées du groupe (événements du calendrier) au jour et au
 * créneau locaux, pour les comparer aux disponibilités des joueurs. Une soirée
 * annulée n'est plus à jouer : elle est écartée.
 */
export function toRaidGroup({ events, ...group }: RaidGroupDto): RaidGroup {
  return {
    ...group,
    sessions: (events ?? [])
      .filter((event) => event.status !== 'CANCELLED')
      .map((event) => ({
        id: event.id,
        title: event.title,
        date: dayjs(event.startTime).format('YYYY-MM-DD'),
        startTime: dayjs(event.startTime).format('HH:mm'),
        endTime: dayjs(event.endTime).format('HH:mm'),
        absentUserIds: event.absentUserIds ?? [],
      })),
  };
}

class RaidGroupService {
  async getWeek(realmId: number, weekStart: string): Promise<RaidGroup[]> {
    const params = new URLSearchParams({ realmId: String(realmId), weekStart });
    const { data } = await apiClient.get(`${BASE}?${params.toString()}`);
    return (data.groups as RaidGroupDto[]).map(toRaidGroup);
  }

  async create(payload: CreateRaidGroupPayload): Promise<RaidGroup> {
    const { data } = await apiClient.post(BASE, payload);
    return toRaidGroup(data.group);
  }

  async update(id: number, realmId: number, payload: UpdateRaidGroupPayload): Promise<RaidGroup> {
    const { data } = await apiClient.put(`${BASE}/${id}?realmId=${realmId}`, payload);
    return toRaidGroup(data.group);
  }

  async delete(id: number, realmId: number): Promise<void> {
    await apiClient.delete(`${BASE}/${id}?realmId=${realmId}`);
  }

  async addMember(
    groupId: number,
    realmId: number,
    payload: AddRaidGroupMemberPayload,
  ): Promise<RaidGroup> {
    const { data } = await apiClient.post(`${BASE}/${groupId}/members?realmId=${realmId}`, payload);
    return toRaidGroup(data.group);
  }

  async updateMemberRole(
    groupId: number,
    realmId: number,
    userId: string,
    role: RaidGroupRole,
  ): Promise<RaidGroup> {
    const { data } = await apiClient.patch(
      `${BASE}/${groupId}/members/${encodeURIComponent(userId)}?realmId=${realmId}`,
      { role },
    );
    return toRaidGroup(data.group);
  }

  async removeMember(groupId: number, realmId: number, userId: string): Promise<RaidGroup> {
    const { data } = await apiClient.delete(
      `${BASE}/${groupId}/members/${encodeURIComponent(userId)}?realmId=${realmId}`,
    );
    return toRaidGroup(data.group);
  }

  /** Recrée dans `weekStart` les groupes de la semaine précédente pour ce raid. */
  async copyPreviousWeek(payload: CopyPreviousRaidWeekPayload): Promise<RaidGroup[]> {
    const { data } = await apiClient.post(`${BASE}/copy-previous-week`, payload);
    return (data.groups as RaidGroupDto[]).map(toRaidGroup);
  }

  /** Crée au calendrier une soirée réservée au groupe : ses membres y sont inscrits. */
  async planSession(payload: PlanRaidGroupSessionPayload): Promise<void> {
    const start = dayjs(`${payload.date}T${payload.startTime}`);
    let end = dayjs(`${payload.date}T${payload.endTime}`);
    // Une fin antérieure au début désigne une soirée qui finit après minuit.
    if (!end.isAfter(start)) end = end.add(1, 'day');
    await eventService.create({
      realmId: payload.realmId,
      raidGroupId: payload.groupId,
      title: payload.title,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      raidDifficultyId: payload.raidDifficultyId,
    });
  }

  /** Détache la soirée du groupe : elle reste au calendrier, ouverte à tous. */
  async unlinkSession(eventId: number, realmId: number): Promise<void> {
    await eventService.update(eventId, realmId, { raidGroupId: null });
  }
}

export const raidGroupService = new RaidGroupService();
