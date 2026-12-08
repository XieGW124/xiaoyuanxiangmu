const statsService = require('../services/stats.service');
const { ok } = require('../http');

function overview(req, res, ctx) {
  return ok(res, statsService.overview(ctx));
}

module.exports = { overview };
