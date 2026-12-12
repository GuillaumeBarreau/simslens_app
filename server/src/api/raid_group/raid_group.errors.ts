export class RaidGroupError extends Error {
  statusCode: number;
  code: string;
  /** Détails lus par le client, relayés tels quels par errorHandler. */
  errors?: Array<Record<string, unknown>>;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'RaidGroupError';
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Le groupe n'existe pas, ou appartient à un autre royaume : même réponse,
 * pour ne pas révéler l'existence d'un groupe ailleurs.
 */
export class RaidGroupNotFoundError extends RaidGroupError {
  constructor() {
    super('Raid group not found', 404, 'not_found');
    this.name = 'RaidGroupNotFoundError';
  }
}

/** Le raid n'existe pas, n'est pas sorti, ou n'est pas de la version du jeu de la guilde. */
export class RaidNotAvailableError extends RaidGroupError {
  constructor() {
    super('Raid not available for this guild', 400, 'raid_not_available');
    this.name = 'RaidNotAvailableError';
  }
}

export class InvalidWeekStartError extends RaidGroupError {
  constructor() {
    super('weekStart must be the day of the weekly reset', 400, 'invalid_week_start');
    this.name = 'InvalidWeekStartError';
  }
}

/** La semaine est terminée : ses groupes sont archivés. */
export class RaidWeekClosedError extends RaidGroupError {
  constructor() {
    super('This raid week is over and can no longer be modified', 409, 'week_closed');
    this.name = 'RaidWeekClosedError';
  }
}

export class RaidGroupNameTakenError extends RaidGroupError {
  constructor(name: string) {
    super(`A group named "${name}" already exists for this raid and week`, 409, 'name_taken');
    this.name = 'RaidGroupNameTakenError';
  }
}

/** 404 : même réponse pour un compte inconnu et un joueur d'une autre guilde. */
export class RaidGroupMemberNotInRealmError extends RaidGroupError {
  constructor() {
    super('User not found on this realm', 404, 'not_found');
    this.name = 'RaidGroupMemberNotInRealmError';
  }
}

export class RaidGroupMemberNotFoundError extends RaidGroupError {
  constructor() {
    super('Member not found', 404, 'not_found');
    this.name = 'RaidGroupMemberNotFoundError';
  }
}

/**
 * Le joueur a déjà son groupe pour ce raid cette semaine. `errors` désigne ce
 * groupe, pour que l'officier puisse demander un déplacement explicite.
 */
export class RaidGroupMemberAlreadyAssignedError extends RaidGroupError {
  constructor(group: { id: number; name: string }) {
    super(
      `This player is already assigned to "${group.name}" for this raid and week`,
      409,
      'already_assigned',
    );
    this.name = 'RaidGroupMemberAlreadyAssignedError';
    this.errors = [{ groupId: group.id, groupName: group.name }];
  }
}

export class RaidGroupMemberAlreadyInGroupError extends RaidGroupError {
  constructor() {
    super('This player is already in this group', 409, 'already_in_group');
    this.name = 'RaidGroupMemberAlreadyInGroupError';
  }
}

export class RaidGroupFullError extends RaidGroupError {
  constructor(maxPlayers: number) {
    super(`This group is full (${maxPlayers} players)`, 409, 'group_full');
    this.name = 'RaidGroupFullError';
  }
}

export class RaidSessionNotFoundError extends RaidGroupError {
  constructor() {
    super('Session not found', 404, 'not_found');
    this.name = 'RaidSessionNotFoundError';
  }
}

export class RaidSessionOutsideWeekError extends RaidGroupError {
  constructor() {
    super('The session must take place during the week of its group', 400, 'session_outside_week');
    this.name = 'RaidSessionOutsideWeekError';
  }
}

export class RaidSessionOverlapError extends RaidGroupError {
  constructor() {
    super('This session overlaps another session of the group', 409, 'session_overlap');
    this.name = 'RaidSessionOverlapError';
  }
}
