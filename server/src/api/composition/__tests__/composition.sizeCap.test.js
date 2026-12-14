const { resolveNominalSize, resolveSizeCap } = require('../composition.constants');

describe('resolveSizeCap', () => {
  it('locks Mythic at 20', () => {
    expect(resolveSizeCap('Mythic', 28, 30)).toBe(20);
  });

  it('caps a flex raid at 30, or at the requested size', () => {
    expect(resolveSizeCap('heroic', 40, undefined)).toBe(30);
    expect(resolveSizeCap('normal', 40, 22)).toBe(22);
    expect(resolveSizeCap('normal', 40, 45)).toBe(30);
  });

  it('never exceeds the pool', () => {
    expect(resolveSizeCap('normal', 12, 25)).toBe(12);
    expect(resolveSizeCap('normal', 12, 25, 40)).toBe(12);
  });

  // WoW Forever : une seule difficulté, la taille vient du raid (raids.maxPlayers).
  it.each([10, 20, 40])('uses the size of a %i-player raid', (maxPlayers) => {
    expect(resolveSizeCap('normal', 60, undefined, maxPlayers)).toBe(maxPlayers);
    expect(resolveSizeCap('normal', 60, 99, maxPlayers)).toBe(maxPlayers);
  });

  it('lets a fixed-size raid be composed smaller', () => {
    expect(resolveSizeCap('normal', 60, 35, 40)).toBe(35);
    expect(resolveSizeCap('normal', 60, 0, 40)).toBe(1);
  });

  it('ignores a raid without a size', () => {
    expect(resolveSizeCap('normal', 60, undefined, null)).toBe(30);
  });
});

describe('resolveNominalSize', () => {
  it('follows the difficulty in Retail', () => {
    expect(resolveNominalSize('mythic')).toBe(20);
    expect(resolveNominalSize('normal')).toBe(25);
    expect(resolveNominalSize(undefined, null)).toBe(25);
  });

  it('follows the raid when it has a fixed size', () => {
    expect(resolveNominalSize('normal', 40)).toBe(40);
    expect(resolveNominalSize('normal', 10)).toBe(10);
  });
});
