import type {
  AddRaidGroupMemberPayload,
  CreateRaidGroupPayload,
  RaidGroup,
  RaidGroupRole,
  RaidGroupSessionPayload,
  UpdateRaidGroupPayload,
} from '../types/raidGroup.types';
import { apiClient } from './api.client';

const BASE = '/1/raid-groups';

class RaidGroupService {
  async getWeek(realmId: number, weekStart: string): Promise<RaidGroup[]> {
    const params = new URLSearchParams({ realmId: String(realmId), weekStart });
    const { data } = await apiClient.get(`${BASE}?${params.toString()}`);
    return data.groups;
  }

  async create(payload: CreateRaidGroupPayload): Promise<RaidGroup> {
    const { data } = await apiClient.post(BASE, payload);
    return data.group;
  }

  async update(id: number, realmId: number, payload: UpdateRaidGroupPayload): Promise<RaidGroup> {
    const { data } = await apiClient.put(`${BASE}/${id}?realmId=${realmId}`, payload);
    return data.group;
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
    return data.group;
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
    return data.group;
  }

  async removeMember(groupId: number, realmId: number, userId: string): Promise<RaidGroup> {
    const { data } = await apiClient.delete(
      `${BASE}/${groupId}/members/${encodeURIComponent(userId)}?realmId=${realmId}`,
    );
    return data.group;
  }

  async addSession(
    groupId: number,
    realmId: number,
    payload: RaidGroupSessionPayload,
  ): Promise<RaidGroup> {
    const { data } = await apiClient.post(
      `${BASE}/${groupId}/sessions?realmId=${realmId}`,
      payload,
    );
    return data.group;
  }

  async updateSession(
    groupId: number,
    realmId: number,
    sessionId: number,
    payload: RaidGroupSessionPayload,
  ): Promise<RaidGroup> {
    const { data } = await apiClient.put(
      `${BASE}/${groupId}/sessions/${sessionId}?realmId=${realmId}`,
      payload,
    );
    return data.group;
  }

  async removeSession(groupId: number, realmId: number, sessionId: number): Promise<RaidGroup> {
    const { data } = await apiClient.delete(
      `${BASE}/${groupId}/sessions/${sessionId}?realmId=${realmId}`,
    );
    return data.group;
  }
}

export const raidGroupService = new RaidGroupService();
