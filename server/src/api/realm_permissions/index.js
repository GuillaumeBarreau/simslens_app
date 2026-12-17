const controller = require('./realm_permissions.controller');
const usecases = require('./usecases');
const repositories = require('./realm_permissions.repository');
const routes = require('./realm_permissions.routes');

module.exports = { controller, usecases, repositories, routes };
