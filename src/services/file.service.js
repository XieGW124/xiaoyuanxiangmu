const fileRepository = require('../repositories/file.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');

function makeStoredName(originalName) {
  const safe = String(originalName).replace(/[^\w.\-\u4e00-\u9fa5]/g, '_').slice(-80);
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}-${safe}`;
}

function assertOwnerOrAdmin(ctx, file) {
  if (!file) throw Errors.notFound('文件不存在');
  if (file.uploader_id !== ctx.userId && !permission.isAdmin(ctx)) {
    throw Errors.outOfScope('无权操作该文件');
  }
}

function upload(ctx, payload) {
  if (!payload.originalName) throw Errors.badRequest('originalName 必填');
  const size = Number(payload.size || 0);
  if (!Number.isInteger(size) || size < 0) throw Errors.badRequest('size 必须为非负整数');
  if (size > 10 * 1024 * 1024) throw Errors.invalidFile('单文件不能超过 10MB');

  const file = fileRepository.create({
    originalName: payload.originalName,
    storedName: makeStoredName(payload.originalName),
    mimeType: payload.mimeType,
    size,
    uploaderId: ctx.userId
  });

  auditRepository.append({
    userId: ctx.userId,
    module: 'file',
    action: 'UPLOAD',
    targetType: 'FILE',
    targetId: file.id,
    detail: { originalName: file.original_name, size: file.size },
    ip: ctx.ip
  });
  return file;
}

function metadata(ctx, id) {
  const file = fileRepository.findById(Number(id));
  assertOwnerOrAdmin(ctx, file);
  return file;
}

function downloadUrl(ctx, id) {
  const file = metadata(ctx, id);
  if (file.status !== 'ACTIVE') throw Errors.invalidStatus('文件已删除');
  return { fileId: file.id, url: `/api/v1/files/${file.id}/content`, expiresIn: 300 };
}

function remove(ctx, id) {
  const file = fileRepository.findById(Number(id));
  assertOwnerOrAdmin(ctx, file);
  const updated = fileRepository.markDeleted(Number(id));

  auditRepository.append({
    userId: ctx.userId,
    module: 'file',
    action: 'DELETE',
    targetType: 'FILE',
    targetId: file.id,
    detail: { originalName: file.original_name },
    ip: ctx.ip
  });
  return updated;
}

module.exports = { upload, metadata, downloadUrl, remove };
