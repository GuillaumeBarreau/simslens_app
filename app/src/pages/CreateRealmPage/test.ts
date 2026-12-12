import { knownCreateRealmError } from './createRealmError';

const t = (key: string) => key;

describe('knownCreateRealmError', () => {
  it('traduit une guilde introuvable chez Blizzard', () => {
    expect(knownCreateRealmError({ httpStatus: 404, message: 'Guild not found' }, t)).toBe(
      'notifications.guild_not_found',
    );
  });

  it('traduit le refus d’une seconde guilde pour le même propriétaire', () => {
    expect(
      knownCreateRealmError(
        { httpStatus: 409, message: 'You already own a guild in this game version' },
        t,
      ),
    ).toBe('notifications.already_owner');
  });

  it('lit aussi le statut d’une erreur Axios brute', () => {
    expect(knownCreateRealmError({ response: { status: 404 } }, t)).toBe(
      'notifications.guild_not_found',
    );
  });

  it('laisse le message du serveur pour les autres refus', () => {
    expect(
      knownCreateRealmError({ httpStatus: 409, message: 'Realm already exists' }, t),
    ).toBeNull();
    expect(knownCreateRealmError({ httpStatus: 400, message: 'Unknown ruleset' }, t)).toBeNull();
    expect(knownCreateRealmError(null, t)).toBeNull();
  });
});
