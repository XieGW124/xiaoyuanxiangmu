const recruitmentService = require('../services/recruitment.service');
const { ok } = require('../http');

function list(req, res, ctx) {
  return ok(res, recruitmentService.list(ctx, req.query));
}

function mine(req, res, ctx) {
  return ok(res, recruitmentService.mine(ctx));
}

function detail(req, res, ctx) {
  return ok(res, recruitmentService.detail(ctx, Number(req.params.id)));
}

function create(req, res, ctx) {
  return ok(res, recruitmentService.create(ctx, req.body));
}

function update(req, res, ctx) {
  return ok(res, recruitmentService.update(ctx, Number(req.params.id), req.body));
}

function submitReview(req, res, ctx) {
  return ok(res, recruitmentService.submitReview(ctx, Number(req.params.id)));
}

function review(req, res, ctx) {
  return ok(res, recruitmentService.review(ctx, Number(req.params.id), req.body));
}

function publish(req, res, ctx) {
  return ok(res, recruitmentService.publish(ctx, Number(req.params.id)));
}

function pause(req, res, ctx) {
  return ok(res, recruitmentService.pause(ctx, Number(req.params.id)));
}

function resume(req, res, ctx) {
  return ok(res, recruitmentService.resume(ctx, Number(req.params.id)));
}

function end(req, res, ctx) {
  return ok(res, recruitmentService.end(ctx, Number(req.params.id)));
}

function getFormSchema(req, res, ctx) {
  return ok(res, recruitmentService.getFormSchema(ctx, Number(req.params.id)));
}

function updateFormSchema(req, res, ctx) {
  return ok(res, recruitmentService.updateFormSchema(ctx, Number(req.params.id), req.body));
}

module.exports = {
  list,
  mine,
  detail,
  create,
  update,
  submitReview,
  review,
  publish,
  pause,
  resume,
  end,
  getFormSchema,
  updateFormSchema
};
