import { describe, expect, it } from 'vitest';

import { isLootOnlyBoss } from './index';

describe('isLootOnlyBoss', () => {
  it('recognises the entries that only carry loot', () => {
    expect(isLootOnlyBoss({ name: 'Bind on Equip' })).toBe(true);
    expect(isLootOnlyBoss({ name: 'Trash' })).toBe(true);
  });

  it('keeps every encounter, the hidden boss included', () => {
    expect(isLootOnlyBoss({ name: 'Umbrinoth' })).toBe(false);
    expect(isLootOnlyBoss({ name: 'Sonya Darkhallow' })).toBe(false);
  });
});
