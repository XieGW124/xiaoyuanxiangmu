const profileService = require('../services/profile.service');
const { ok } = require('../http');

function get(req, res, ctx) {
  return ok(res, profileService.get(ctx));
}

function update(req, res, ctx) {
  return ok(res, profileService.update(ctx, req.body));
}

module.exports = { get, update };
