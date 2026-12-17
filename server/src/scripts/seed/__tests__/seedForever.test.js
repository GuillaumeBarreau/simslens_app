/**
 * Chargement des données WoW Forever (seedForever), contre une base simulée :
 * seuls les appels utiles aux assertions sont examinés.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { seedForever } from '../seedForever';

const DATA = path.join(__dirname, '../../data/forever');
const gear = fs
  .readFileSync(path.join(DATA, 'gear.jsonl'), 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));
const raidItems = JSON.parse(fs.readFileSync(path.join(DATA, 'items.json'), 'utf8'));

const CLASSES = [
  'warrior',
  'paladin',
  'hunter',
  'rogue',
  'priest',
  'shaman',
  'mage',
  'warlock',
  'druid',
];

/** Base simulée : chaque méthode d'un modèle est une fonction espionne. */
function fakePrisma() {
  const models = {};
  const model = (name) => {
    models[name] ??= new Proxy(
      {},
      { get: (target, method) => (target[method] ??= vi.fn().mockResolvedValue({ count: 0 })) },
    );
    return models[name];
  };
  const prisma = new Proxy(
    {},
    {
      get: (_, name) =>
        name === '$transaction' ? (operations) => Promise.all(operations) : model(name),
    },
  );
  model('classes').findMany.mockResolvedValue(
    CLASSES.map((name, index) => ({ id: index + 1, name })),
  );
  model('difficulties').findMany.mockResolvedValue([{ name: 'normal' }]);
  return { prisma, models };
}

describe('seedForever — items no longer published (SIMS-145)', () => {
  it('takes them out of the wishlist categories without deleting them', async () => {
    const { prisma, models } = fakePrisma();
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await seedForever(prisma);

    expect(models.items.deleteMany).not.toHaveBeenCalled();
    expect(models.items.updateMany).toHaveBeenCalledTimes(1);
    const [{ where, data }] = models.items.updateMany.mock.calls[0];
    expect(data).toEqual({ source: null });
    expect(where).toMatchObject({
      gameVersion: 'forever',
      source: { in: ['craft', 'pvp', 'other'] },
    });
    // Tout objet publié (raid ou hors raid) est épargné.
    const kept = new Set(where.id.notIn);
    expect(kept.size).toBe(new Set([...raidItems, ...gear].map((i) => i.blizzardId)).size);
    expect(kept.has(1_000_000_000 + 18465)).toBe(true);
  });
});
