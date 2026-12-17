import { ValidationError } from '../../shared/errors/AppError';

/** Permission absente de l'enum `Permission`. */
export class UnknownPermissionError extends ValidationError {
  constructor(permission: string) {
    super(`Unknown permission: ${permission}`, [], { code: 'unknown_permission' });
    this.name = 'UnknownPermissionError';
  }
}

/** Permission qu'aucune guilde ne règle (gestion du royaume). */
export class LockedPermissionError extends ValidationError {
  constructor(permission: string) {
    super(`Permission ${permission} cannot be changed`, [], { code: 'locked_permission' });
    this.name = 'LockedPermissionError';
  }
}
