const userRepository = require('./repositories/user.repository');
const { Errors } = require('./utils/errors');

function buildContext(req) {
  let rawUserId = req.headers['x-user-id'];
  const authorization = req.headers.authorization;

  if (!rawUserId && authorization && authorization.startsWith('Bearer ')) {
    rawUserId = authorization.slice(7).trim();
  }

  const userId = Number(rawUserId || process.env.DEFAULT_USER_ID || 1);
  const user = userRepository.findById(userId);
  if (!user) throw Errors.unauthorized('用户不存在');
  if (user.status !== 'ACTIVE') throw Errors.forbidden('账号已停用');

  const roleRows = userRepository.getUserRoles(userId);
  const roles = roleRows.map((row) => row.code);
  const dataScopes = roleRows.map((row) => row.data_scope);

  return {
    userId,
    user,
    roles,
    dataScopes,
    student: userRepository.findStudentByUserId(userId),
    ip: req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : ''
  };
}

module.exports = { buildContext };
