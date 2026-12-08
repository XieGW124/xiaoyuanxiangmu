const notificationRepository = require('../repositories/notification.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');

function list(ctx, status) {
  return notificationRepository.list(ctx.userId, status);
}

function unreadCount(ctx) {
  return { count: notificationRepository.unreadCount(ctx.userId) };
}

function markRead(ctx, id) {
  const notification = notificationRepository.findById(id);
  if (!notification) throw Errors.notFound('消息不存在');
  if (notification.user_id !== ctx.userId && !permission.isAdmin(ctx)) {
    throw Errors.outOfScope('无权操作他人消息');
  }
  const updated = notificationRepository.markRead(ctx.userId, id);
  if (!updated && !permission.isAdmin(ctx)) throw Errors.notFound('消息不存在');
  return updated || notificationRepository.findById(id);
}

function markAllRead(ctx) {
  return { updated: notificationRepository.markAllRead(ctx.userId) };
}

module.exports = { list, unreadCount, markRead, markAllRead };
