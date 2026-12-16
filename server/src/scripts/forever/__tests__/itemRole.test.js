import { roleOf } from '../lib/itemRole';
import { parseTooltip } from '../lib/wowheadTooltip';

// Fragments au format des infobulles Wowhead Forever (commentaires et balises compris).
const line = (text) => `<table><tr><td><span class="q2">${text}</span></td></tr></table>`;
const stats = '<span><!--stat7-->+18 Stamina</span><br><span><!--stat5-->+12 Intellect</span>';

describe('roleOf', () => {
  it('reads a healer item from « healing done » alone', () => {
    expect(roleOf(stats + line('Equip: Increases healing done by up to <!--rtg-->42.'))).toBe(
      'healer',
    );
  });

  it('reads a tank item from defense, dodge, parry or block', () => {
    expect(roleOf(stats + line('Equip: Increased Defense +<!--rtg-->7.'))).toBe('tank');
    expect(roleOf(line('Equip: Increases your chance to Dodge an attack by 1%.'))).toBe('tank');
    expect(roleOf(line('Equip: Increases your chance to Parry an attack by 1%.'))).toBe('tank');
    expect(roleOf(line('Equip: Increases your chance to Block attacks with a shield by 2%.'))).toBe(
      'tank',
    );
    expect(roleOf('<span>+23 Block Value</span>')).toBe('tank');
  });

  it('counts « damage and healing » and plain stats as DPS', () => {
    expect(
      roleOf(
        stats +
          line(
            'Equip: Increases damage and healing done by magical spells and effects by up to 26.',
          ),
      ),
    ).toBe('dps');
    expect(roleOf(stats)).toBe('dps');
    expect(roleOf(line('Equip: +24 Attack Power.'))).toBe('dps');
    expect(roleOf(line('Chance on hit: Steals 125 life from target enemy.'))).toBe('dps');
  });

  it('counts a weapon without any stat as DPS', () => {
    expect(roleOf('<span>109 - 165 Damage</span>', { itemClass: 2 })).toBe('dps');
  });

  it('gives no role to an item without stats (set token, quest item)', () => {
    expect(roleOf('<span>Binds when picked up</span><br>Classes: Mage')).toBeNull();
    // Le blocage de base d'un bouclier (« 40 Block ») n'est pas une statistique de tank.
    expect(roleOf('<span>2100 Armor</span><br><span>40 Block</span>')).toBeNull();
  });

  it('lets defense win over healing on the same item', () => {
    expect(
      roleOf(
        line('Equip: Increased Defense +5.') + line('Equip: Increases healing done by up to 20.'),
      ),
    ).toBe('tank');
  });
});

describe('parseTooltip — role', () => {
  it('exposes the role with the other fields of the tooltip', () => {
    const tooltip = `<table width="100%"><tr><td>Head</td><th><!--scstart4:4--><span>Plate</span></th></tr></table>${line('Equip: Increased Defense +7.')}`;
    const parsed = parseTooltip(1, { name: 'Helm', quality: 4, icon: 'i', tooltip });
    expect(parsed.role).toBe('tank');
  });
});
