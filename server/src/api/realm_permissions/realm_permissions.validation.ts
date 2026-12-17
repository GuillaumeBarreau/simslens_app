import Joi from 'joi';

import { CONFIGURABLE_ROLES } from '../../shared/realmRolePermissions';
import { routeId } from '../../shared/validation/routeId';

/** Chiffres seuls : même lecture que checkPermission (SIMS-173). */
export const realmIdParam = Joi.object({
  realmId: routeId.required(),
});

export const roleParams = Joi.object({
  realmId: routeId.required(),
  role: Joi.string()
    .valid(...CONFIGURABLE_ROLES)
    .required(),
});

/**
 * `{ permissions: { assign_loot: true, … } }` : seules les permissions
 * envoyées changent. Leur existence est vérifiée par le usecase.
 */
export const updateRolePermissionsBody = Joi.object({
  permissions: Joi.object().pattern(Joi.string(), Joi.boolean().strict()).min(1).required(),
});
