import type { Request, Response } from 'express';

import * as usecases from './usecases';

export function list(_req: Request, res: Response) {
  // Configuration du code, identique pour tous : le navigateur peut la garder une heure.
  res.set('Cache-Control', 'public, max-age=3600');
  res.json(usecases.listGameVersions());
}
