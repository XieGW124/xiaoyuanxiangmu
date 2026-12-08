const { getDb } = require('../db');

function create(payload) {
  const result = getDb().prepare(`
    INSERT INTO notifications(user_id, title, content, channel, status, related_type, related_id)
    VALUES(?, ?, ?, ?, 'SENT', ?, ?)
  `).run(
    payload.userId,
    payload.title,
    payload.content,
    payload.channel || 'IN_APP',
    payload.relatedType || null,
    payload.relatedId || null
  );
  return findById(Number(result.lastInsertRowid));
}

function findById(id) {
  return getDb().prepare('SELECT * FROM notifications WHERE id = ?').get(id);
}

function list(userId, status) {
  const sql = `
    SELECT * FROM notifications
    WHERE user_id = ?
    ${status ? 'AND status = ?' : ''}
    ORDER BY id DESC
  `;
  const params = status ? [userId, status] : [userId];
  return getDb().prepare(sql).all(...params);
}

function unreadCount(userId) {
  return getDb().prepare(`
    SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND status = 'SENT'
  `).get(userId).count;
}

function markRead(userId, id) {
  const result = getDb().prepare(`
    UPDATE notifications SET status = 'READ', read_at = datetime('now'), updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(id, userId);
  if (result.changes === 0) return null;
  return findById(id);
}

function markAllRead(userId) {
  return getDb().prepare(`
    UPDATE notifications SET status = 'READ', read_at = datetime('now'), updated_at = datetime('now')
    WHERE user_id = ? AND status = 'SENT'
  `).run(userId).changes;
}

module.exports = { create, findById, list, unreadCount, markRead, markAllRead };
