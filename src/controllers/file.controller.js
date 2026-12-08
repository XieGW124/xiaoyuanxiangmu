const fileService = require('../services/file.service');
const { ok } = require('../http');

function upload(req, res, ctx) {
  return ok(res, fileService.upload(ctx, req.body));
}

function metadata(req, res, ctx) {
  return ok(res, fileService.metadata(ctx, Number(req.params.id)));
}

function downloadUrl(req, res, ctx) {
  return ok(res, fileService.downloadUrl(ctx, Number(req.params.id)));
}

function remove(req, res, ctx) {
  return ok(res, fileService.remove(ctx, Number(req.params.id)));
}

module.exports = { upload, metadata, downloadUrl, remove };
