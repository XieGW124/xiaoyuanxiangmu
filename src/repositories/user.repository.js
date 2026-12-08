const { getDb } = require('../db');

function findById(id) {
  return getDb().prepare(`
    SELECT id, username, display_name, phone, email, status, identity_verified, created_at, updated_at
    FROM users WHERE id = ?
  `).get(id);
}

function findByUsername(username) {
  return getDb().prepare('SELECT * FROM users WHERE username = ?').get(username);
}

function getRoleCodes(userId) {
  return getDb().prepare(`
    SELECT r.code
    FROM roles r
    JOIN user_roles ur ON ur.role_id = r.id
    WHERE ur.user_id = ?
    ORDER BY r.id
  `).all(userId).map((row) => row.code);
}

function getUserRoles(userId) {
  return getDb().prepare(`
    SELECT r.code, ur.data_scope
    FROM roles r
    JOIN user_roles ur ON ur.role_id = r.id
    WHERE ur.user_id = ?
    ORDER BY r.id
  `).all(userId);
}

function findStudentByUserId(userId) {
  return getDb().prepare('SELECT * FROM students WHERE user_id = ?').get(userId);
}

function findStudentById(id) {
  return getDb().prepare('SELECT * FROM students WHERE id = ?').get(id);
}

function updateProfile(userId, payload) {
  const db = getDb();
  const fields = [];
  const values = [];

  if (payload.displayName !== undefined) {
    fields.push('display_name = ?');
    values.push(payload.displayName);
  }
  if (payload.phone !== undefined) {
    fields.push('phone = ?');
    values.push(payload.phone);
  }
  if (payload.email !== undefined) {
    fields.push('email = ?');
    values.push(payload.email);
  }
  if (fields.length === 0) return findById(userId);

  values.push(userId);
  db.prepare(`UPDATE users SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...values);

  if (payload.displayName !== undefined) {
    db.prepare(`UPDATE students SET name = ?, updated_at = datetime('now') WHERE user_id = ?`)
      .run(payload.displayName, userId);
  }
  if (payload.phone !== undefined) {
    db.prepare(`UPDATE students SET phone = ?, updated_at = datetime('now') WHERE user_id = ?`)
      .run(payload.phone, userId);
  }
  if (payload.email !== undefined) {
    db.prepare(`UPDATE students SET email = ?, updated_at = datetime('now') WHERE user_id = ?`)
      .run(payload.email, userId);
  }

  return findById(userId);
}

module.exports = {
  findById,
  findByUsername,
  getRoleCodes,
  getUserRoles,
  findStudentByUserId,
  findStudentById,
  updateProfile
};
