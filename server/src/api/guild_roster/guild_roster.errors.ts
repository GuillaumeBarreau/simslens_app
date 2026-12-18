import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/AppError';

/** Roster inconnu, ou d'une autre guilde : même réponse, rien n'est révélé. */
export class GuildRosterNotFoundError extends NotFoundError {
  constructor() {
    super('Roster');
    this.name = 'GuildRosterNotFoundError';
  }
}

/** Deux rosters d'une guilde ne portent pas le même nom. */
export class GuildRosterNameTakenError extends ConflictError {
  constructor(name: string) {
    super(`A roster named "${name}" already exists`, { code: 'name_taken' });
    this.name = 'GuildRosterNameTakenError';
  }
}

/** Assignation d'un personnage qui n'est pas (ou plus) dans la guilde. */
export class CharacterOutsideRealmError extends ValidationError {
  constructor(characterIds: number[]) {
    super(`Characters outside this guild: ${characterIds.join(', ')}`, [], {
      code: 'character_outside_realm',
    });
    this.name = 'CharacterOutsideRealmError';
  }
}

/** Nouvel ordre qui ne liste pas exactement les rosters de la guilde. */
export class GuildRosterOrderMismatchError extends ValidationError {
  constructor() {
    super('The order must list every roster of the guild exactly once', [], {
      code: 'order_mismatch',
    });
    this.name = 'GuildRosterOrderMismatchError';
  }
}
