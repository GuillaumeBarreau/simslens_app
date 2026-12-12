import type { Request, Response } from 'express';

import { requireUserId } from '../../shared/http/requestUser';
import { validated } from '../../shared/middleware/validated';
import type { SessionInput, UpdateRaidGroupInput } from './raid_group.types';
import * as usecases from './usecases';

/**
 * L'appartenance du groupe au royaume est vérifiée en amont par
 * requireGroupInRealm, montée sur chaque route :id.
 */

type GroupParams = { id: number };

export async function list(req: Request, res: Response) {
  const filters = validated<{ realmId: number; weekStart: Date; raidId?: number }>(req, 'query');
  res.json({ groups: await usecases.listGroups(filters) });
}

export async function getById(req: Request, res: Response) {
  const { id } = validated<GroupParams>(req, 'params');
  res.json({ group: await usecases.getGroup(id) });
}

export async function create(req: Request, res: Response) {
  const createdBy = requireUserId(req);
  const input = validated<{
    realmId: number;
    raidId: number;
    weekStart: Date;
    name?: string;
    note?: string | null;
  }>(req, 'body');

  res.status(201).json({ group: await usecases.createGroup({ ...input, createdBy }) });
}

export async function update(req: Request, res: Response) {
  const { id } = validated<GroupParams>(req, 'params');
  const changes = validated<UpdateRaidGroupInput>(req, 'body');
  res.json({ group: await usecases.updateGroup(id, changes) });
}

export async function remove(req: Request, res: Response) {
  const { id } = validated<GroupParams>(req, 'params');
  await usecases.removeGroup(id);
  res.json({ success: true });
}

export async function addMember(req: Request, res: Response) {
  const { id } = validated<GroupParams>(req, 'params');
  const { userId, role, move } = validated<{ userId: string; role: string; move: boolean }>(
    req,
    'body',
  );
  res.status(201).json({ group: await usecases.addGroupMember(id, userId, role, { move }) });
}

export async function updateMember(req: Request, res: Response) {
  const { id, userId } = validated<GroupParams & { userId: string }>(req, 'params');
  const { role } = validated<{ role: string }>(req, 'body');
  res.json({ group: await usecases.updateGroupMemberRole(id, userId, role) });
}

export async function removeMember(req: Request, res: Response) {
  const { id, userId } = validated<GroupParams & { userId: string }>(req, 'params');
  res.json({ group: await usecases.removeGroupMember(id, userId) });
}

export async function addSession(req: Request, res: Response) {
  const { id } = validated<GroupParams>(req, 'params');
  const input = validated<SessionInput>(req, 'body');
  res.status(201).json({ group: await usecases.addGroupSession(id, input) });
}

export async function updateSession(req: Request, res: Response) {
  const { id, sessionId } = validated<GroupParams & { sessionId: number }>(req, 'params');
  const input = validated<SessionInput>(req, 'body');
  res.json({ group: await usecases.updateGroupSession(id, sessionId, input) });
}

export async function removeSession(req: Request, res: Response) {
  const { id, sessionId } = validated<GroupParams & { sessionId: number }>(req, 'params');
  res.json({ group: await usecases.removeGroupSession(id, sessionId) });
}
