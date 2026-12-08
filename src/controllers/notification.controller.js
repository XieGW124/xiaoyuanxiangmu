const notificationService = require('../services/notification.service');
const { ok } = require('../http');

function list(req, res, ctx) {
  return ok(res, notificationService.list(ctx, req.query.status));
}

function unreadCount(req, res, ctx) {
  return ok(res, notificationService.unreadCount(ctx));
}

function markRead(req, res, ctx) {
  return ok(res, notificationService.markRead(ctx, Number(req.params.id)));
}

function markAllRead(req, res, ctx) {
  return ok(res, notificationService.markAllRead(ctx));
}

module.exports = { list, unreadCount, markRead, markAllRead };
