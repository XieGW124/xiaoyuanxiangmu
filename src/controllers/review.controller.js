const reviewService = require('../services/review.service');
const { ok } = require('../http');

function list(req, res, ctx) {
  return ok(res, reviewService.list(ctx, req.query));
}

function detail(req, res, ctx) {
  return ok(res, reviewService.detail(ctx, Number(req.params.id)));
}

function decision(req, res, ctx) {
  return ok(res, reviewService.decision(ctx, Number(req.params.id), req.body));
}

function waitlist(req, res, ctx) {
  return ok(res, reviewService.waitlist(ctx, Number(req.params.id), req.body));
}

function promote(req, res, ctx) {
  return ok(res, reviewService.promote(ctx, Number(req.params.id), req.body));
}

function logs(req, res, ctx) {
  return ok(res, reviewService.logs(ctx, Number(req.params.id)));
}

function exportList(req, res, ctx) {
  return ok(res, reviewService.exportList(ctx, req.query));
}

module.exports = { list, detail, decision, waitlist, promote, logs, exportList };
