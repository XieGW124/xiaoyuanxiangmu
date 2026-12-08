const applicationService = require('../services/application.service');
const { ok } = require('../http');

function listMine(req, res, ctx) {
  return ok(res, applicationService.listMine(ctx, req.query.status));
}

function detail(req, res, ctx) {
  return ok(res, applicationService.detail(ctx, Number(req.params.id)));
}

function precheck(req, res, ctx) {
  const recruitmentId = req.query.recruitmentId || req.body.recruitmentId;
  return ok(res, applicationService.precheck(ctx, Number(recruitmentId)));
}

function submit(req, res, ctx) {
  const key = req.headers['idempotency-key'];
  return ok(res, applicationService.submit(ctx, req.body, key));
}

function modify(req, res, ctx) {
  return ok(res, applicationService.modify(ctx, Number(req.params.id), req.body));
}

function withdraw(req, res, ctx) {
  return ok(res, applicationService.withdraw(ctx, Number(req.params.id), req.body));
}

function confirm(req, res, ctx) {
  return ok(res, applicationService.confirm(ctx, Number(req.params.id), req.body));
}

module.exports = { listMine, detail, precheck, submit, modify, withdraw, confirm };
