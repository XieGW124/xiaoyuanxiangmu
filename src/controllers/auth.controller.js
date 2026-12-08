const authService = require('../services/auth.service');
const { ok } = require('../http');

function me(req, res, ctx) {
  return ok(res, authService.me(ctx));
}

module.exports = { me };
