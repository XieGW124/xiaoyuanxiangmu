const userRepository = require('../repositories/user.repository');
const auditRepository = require('../repositories/audit.repository');
const authService = require('./auth.service');
const { Errors } = require('../utils/errors');
const { isPhone, isEmail } = require('../utils/validate');

function get(ctx) {
  return authService.me(ctx);
}

function update(ctx, payload) {
  if (payload.phone !== undefined && !isPhone(payload.phone)) {
    throw Errors.badRequest('手机号格式不正确');
  }
  if (payload.email !== undefined && !isEmail(payload.email)) {
    throw Errors.badRequest('邮箱格式不正确');
  }
  if (payload.displayName !== undefined && String(payload.displayName).trim().length < 2) {
    throw Errors.badRequest('姓名至少 2 个字符');
  }

  const updated = userRepository.updateProfile(ctx.userId, {
    displayName: payload.displayName,
    phone: payload.phone,
    email: payload.email
  });

  auditRepository.append({
    userId: ctx.userId,
    module: 'profile',
    action: 'UPDATE',
    targetType: 'USER',
    targetId: ctx.userId,
    detail: { fields: Object.keys(payload) },
    ip: ctx.ip
  });

  return {
    id: updated.id,
    username: updated.username,
    displayName: updated.display_name,
    phone: updated.phone,
    email: updated.email
  };
}

module.exports = { get, update };
