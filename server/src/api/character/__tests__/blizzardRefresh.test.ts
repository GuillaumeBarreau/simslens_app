// Mise à jour d'une fiche depuis l'API Blizzard de sa version : seul ce que
// l'API donne est écrit.

import { snapshotFields } from '../blizzardRefresh';

const RETAIL = {
  ilvl: 640,
  thumbnail: '1/2-avatar.jpg',
  activeSpec: 'Blood',
  mythicPlus: { currentPeriodKeyCount: 4, score: 2800, ManaforgeBuff: 6 },
};

describe('snapshotFields', () => {
  it('écrit niveau d’objet, vignette, score et renommée de Retail', () => {
    expect(snapshotFields(RETAIL)).toEqual({
      lastModified: expect.any(Date),
      ilvl: 640,
      thumbnail: '1/2-avatar.jpg',
      score: 2800,
      ManaforgeBuff: '6',
    });
  });

  it('n’écrit le nombre de clés que sur demande (liaison, pas la synchro planifiée)', () => {
    expect(snapshotFields(RETAIL)).not.toHaveProperty('currentPeriodKeyCount');
    expect(snapshotFields(RETAIL, { withKeyCount: true })).toMatchObject({
      currentPeriodKeyCount: 4,
    });
  });

  it('garde le niveau d’objet et les scores quand l’API de la version ne les donne pas (Forever)', () => {
    const fields = snapshotFields({
      ilvl: null,
      thumbnail: '6841/254/423166-avatar.jpg',
      activeSpec: 'Arcane',
      mythicPlus: null,
    });
    expect(fields).toEqual({
      lastModified: expect.any(Date),
      thumbnail: '6841/254/423166-avatar.jpg',
    });
  });

  it('n’efface pas une vignette par une vignette vide', () => {
    expect(snapshotFields({ ...RETAIL, thumbnail: '  ' })).not.toHaveProperty('thumbnail');
    expect(snapshotFields({ ...RETAIL, thumbnail: null })).not.toHaveProperty('thumbnail');
  });
});
