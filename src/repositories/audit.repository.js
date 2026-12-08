const { getDb } = require('../db');

function append(payload) {
  const result = getDb().prepare(`
    INSERT INTO audit_logs(user_id, module, action, target_type, target_id, detail, ip, result)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.userId || null,
    payload.module,
    payload.action,
    payload.targetType || null,
    payload.targetId || null,
    payload.detail ? JSON.stringify(payload.detail) : null,
    payload.ip || null,
    payload.result || 'SUCCESS'
  );
  return Number(result.lastInsertRowid);
}

function list({ module, userId, result } = {}) {
  const where = [];
  const values = [];
  if (module) {
    where.push('module = ?');
    values.push(module);
  }
  if (userId) {
    where.push('user_id = ?');
    values.push(userId);
  }
  if (result) {
    where.push('result = ?');
    values.push(result);
  }
  return getDb().prepare(`
    SELECT * FROM audit_logs
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY id DESC LIMIT 200
  `).all(...values);
}

module.exports = { append, list };
