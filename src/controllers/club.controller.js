const clubService = require('../services/club.service');
const { ok } = require('../http');

function list(req, res, ctx) {
  return ok(res, clubService.list(ctx, req.query));
}

function detail(req, res, ctx) {
  return ok(res, clubService.detail(ctx, Number(req.params.id)));
}

function create(req, res, ctx) {
  return ok(res, clubService.create(ctx, req.body));
}

function update(req, res, ctx) {
  return ok(res, clubService.update(ctx, Number(req.params.id), req.body));
}

function submitReview(req, res, ctx) {
  return ok(res, clubService.submitReview(ctx, Number(req.params.id)));
}

function review(req, res, ctx) {
  return ok(res, clubService.review(ctx, Number(req.params.id), req.body));
}

function setStatus(req, res, ctx) {
  return ok(res, clubService.setStatus(ctx, Number(req.params.id), req.body));
}

function listMembers(req, res, ctx) {
  return ok(res, clubService.listMembers(ctx, Number(req.params.id)));
}

function addMember(req, res, ctx) {
  return ok(res, clubService.addMember(ctx, Number(req.params.id), req.body));
}

function removeMember(req, res, ctx) {
  return ok(res, clubService.removeMember(ctx, Number(req.params.id), Number(req.params.userId), req.params.roleInClub));
}

module.exports = {
  list,
  detail,
  create,
  update,
  submitReview,
  review,
  setStatus,
  listMembers,
  addMember,
  removeMember
};
