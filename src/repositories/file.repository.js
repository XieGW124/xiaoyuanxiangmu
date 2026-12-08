const { getDb } = require('../db');

function create(payload) {
  const result = getDb().prepare(`
    INSERT INTO file_assets(original_name, stored_name, mime_type, size, uploader_id, status)
    VALUES(?, ?, ?, ?, ?, 'ACTIVE')
  `).run(payload.originalName, payload.storedName, payload.mimeType || null, payload.size || 0, payload.uploaderId);
  return findById(Number(result.lastInsertRowid));
}

function findById(id) {
  return getDb().prepare('SELECT * FROM file_assets WHERE id = ?').get(id);
}

function markDeleted(id) {
  getDb().prepare(`UPDATE file_assets SET status = 'DELETED' WHERE id = ?`).run(id);
  return findById(id);
}

module.exports = { create, findById, markDeleted };
