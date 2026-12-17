// Liste des boss avec leur butin : la table de liaison est aplatie, et un butin
// cité par une seule source (boss_drop.confirmed à false) est signalé (SIMS-141).

import bossRepository from '../boss_listed.repository';
import { listBosses } from '../usecases/listBosses';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('listBosses', () => {
  it('flattens the loot and flags only the unconfirmed drops', async () => {
    const find = vi.spyOn(bossRepository, 'listBosses').mockResolvedValue([
      {
        id: 1000001007,
        name: "Del'lynar Songwood",
        loots: [
          { itemId: 1, confirmed: true, item: { id: 1, name: 'Inverted Stopwatch' } },
          { itemId: 2, confirmed: false, item: { id: 2, name: 'Circlet of Preserved Moments' } },
          // Ligne d'avant la colonne : traitée comme confirmée.
          { itemId: 3, item: { id: 3, name: 'Flickerstep Treads' } },
        ],
      },
      { id: 1000001008, name: 'Sonya Darkhallow' },
    ] as never);

    const bosses = await listBosses('Forever', 'progression');

    expect(find).toHaveBeenCalledWith('Forever', 'progression');
    expect(bosses[0]).not.toHaveProperty('loots');
    expect(bosses[0].loot).toEqual([
      { id: 1, name: 'Inverted Stopwatch' },
      { id: 2, name: 'Circlet of Preserved Moments', unconfirmed: true },
      { id: 3, name: 'Flickerstep Treads' },
    ]);
    expect(bosses[1].loot).toEqual([]);
  });
});
