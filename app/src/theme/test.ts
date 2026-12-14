import { themeOf } from '.';
import { theme as retailTheme } from './dark';
import { foreverBrand } from './forever';

describe('themeOf', () => {
  it('garde le thème de Retail pour Retail et pour une version sans thème propre', () => {
    expect(themeOf('retail')).toBe(retailTheme);
    expect(themeOf('classic')).toBe(retailTheme);
  });

  it('donne à WoW Forever les couleurs de son logo, sans toucher au reste', () => {
    const forever = themeOf('forever');
    expect(forever.colors?.brand).toEqual(foreverBrand);
    expect(forever.colors?.brand).not.toEqual(retailTheme.colors?.brand);
    expect(forever.colors?.deepBlue).toEqual(retailTheme.colors?.deepBlue);
    expect(forever.components?.Modal).toBe(retailTheme.components?.Modal);
  });
});
