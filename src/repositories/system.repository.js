const { getDb } = require('../db');

function listDictionaries(type) {
  const sql = type
    ? 'SELECT * FROM dictionaries WHERE type = ? AND status = ? ORDER BY sort, id'
    : 'SELECT * FROM dictionaries WHERE status = ? ORDER BY type, sort, id';
  const params = type ? [type, 'ACTIVE'] : ['ACTIVE'];
  return getDb().prepare(sql).all(...params);
}

function replaceDictionaryItems(type, items) {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE dictionaries SET status = 'DISABLED' WHERE type = ?`).run(type);
    const upsert = db.prepare(`
      INSERT INTO dictionaries(type, code, name, sort, status)
      VALUES(?, ?, ?, ?, 'ACTIVE')
      ON CONFLICT(type, code) DO UPDATE SET name = excluded.name, sort = excluded.sort, status = 'ACTIVE'
    `);
    items.forEach((item, index) => {
      upsert.run(type, item.code, item.name, item.sort === undefined ? index : item.sort);
    });
    db.exec('COMMIT');
    return listDictionaries(type);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function listSemesters() {
  return getDb().prepare('SELECT * FROM semesters ORDER BY start_date DESC, id DESC').all();
}

function createSemester(payload) {
  const result = getDb().prepare(`
    INSERT INTO semesters(name, start_date, end_date, status) VALUES(?, ?, ?, ?)
  `).run(payload.name, payload.startDate, payload.endDate, payload.status || 'UPCOMING');
  return getDb().prepare('SELECT * FROM semesters WHERE id = ?').get(Number(result.lastInsertRowid));
}

function updateSemester(id, payload) {
  const fields = [];
  const values = [];
  const allowed = {
    name: 'name',
    startDate: 'start_date',
    endDate: 'end_date',
    status: 'status'
  };
  for (const [key, column] of Object.entries(allowed)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key]);
    }
  }
  if (fields.length === 0) {
    return getDb().prepare('SELECT * FROM semesters WHERE id = ?').get(id);
  }
  values.push(id);
  getDb().prepare(`UPDATE semesters SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getDb().prepare('SELECT * FROM semesters WHERE id = ?').get(id);
}

function listAnnouncements(status) {
  const sql = status
    ? 'SELECT * FROM announcements WHERE status = ? ORDER BY id DESC'
    : 'SELECT * FROM announcements ORDER BY id DESC';
  return getDb().prepare(sql).all(...(status ? [status] : []));
}

function findAnnouncement(id) {
  return getDb().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
}

function createAnnouncement(payload) {
  const result = getDb().prepare(`
    INSERT INTO announcements(title, content, status, published_at, created_by)
    VALUES(?, ?, ?, ?, ?)
  `).run(
    payload.title,
    payload.content,
    payload.status || 'DRAFT',
    payload.status === 'PUBLISHED' ? new Date().toISOString() : null,
    payload.createdBy
  );
  return findAnnouncement(Number(result.lastInsertRowid));
}

function updateAnnouncement(id, payload) {
  const fields = [];
  const values = [];
  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title);
  }
  if (payload.content !== undefined) {
    fields.push('content = ?');
    values.push(payload.content);
  }
  if (payload.status !== undefined) {
    fields.push('status = ?');
    values.push(payload.status);
    fields.push('published_at = ?');
    values.push(payload.status === 'PUBLISHED' ? new Date().toISOString() : null);
  }
  if (fields.length > 0) {
    fields.push('updated_at = datetime(\'now\')');
    values.push(id);
    getDb().prepare(`UPDATE announcements SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
  return findAnnouncement(id);
}

function listUsers() {
  return getDb().prepare(`
    SELECT id, username, display_name, phone, email, status, identity_verified, created_at
    FROM users ORDER BY id
  `).all();
}

function setUserStatus(id, status) {
  getDb().prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, id);
  return getDb().prepare('SELECT id, username, display_name, status FROM users WHERE id = ?').get(id);
}

function listRoles() {
  return getDb().prepare('SELECT * FROM roles ORDER BY id').all();
}

function findRoleByCode(code) {
  return getDb().prepare('SELECT * FROM roles WHERE code = ?').get(code);
}

function createRole(payload) {
  const result = getDb().prepare('INSERT INTO roles(code, name, description) VALUES(?, ?, ?)')
    .run(payload.code, payload.name, payload.description || null);
  return getDb().prepare('SELECT * FROM roles WHERE id = ?').get(Number(result.lastInsertRowid));
}

function updateRole(id, payload) {
  const fields = [];
  const values = [];
  if (payload.name !== undefined) {
    fields.push('name = ?');
    values.push(payload.name);
  }
  if (payload.description !== undefined) {
    fields.push('description = ?');
    values.push(payload.description);
  }
  if (fields.length > 0) {
    values.push(id);
    getDb().prepare(`UPDATE roles SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
  return getDb().prepare('SELECT * FROM roles WHERE id = ?').get(id);
}

function assignRole(userId, roleId) {
  const result = getDb().prepare(`
    INSERT OR IGNORE INTO user_roles(user_id, role_id, data_scope) VALUES(?, ?, 'ALL')
  `).run(userId, roleId);
  return result.changes > 0;
}

function listPrivacyPolicies() {
  return getDb().prepare('SELECT * FROM privacy_policies ORDER BY id DESC').all();
}

function activePrivacyPolicy() {
  return getDb().prepare(`SELECT * FROM privacy_policies WHERE status = 'ACTIVE' ORDER BY id DESC LIMIT 1`).get();
}

function createPrivacyPolicy(payload) {
  const result = getDb().prepare(`
    INSERT INTO privacy_policies(version, content, status, effective_at) VALUES(?, ?, ?, ?)
  `).run(
    payload.version,
    payload.content,
    payload.status || 'DRAFT',
    payload.status === 'ACTIVE' ? new Date().toISOString() : null
  );
  return getDb().prepare('SELECT * FROM privacy_policies WHERE id = ?').get(Number(result.lastInsertRowid));
}

function listConsents(userId) {
  return getDb().prepare(`
    SELECT pc.*, pp.version
    FROM privacy_consents pc JOIN privacy_policies pp ON pp.id = pc.policy_id
    WHERE pc.user_id = ? ORDER BY pc.id DESC
  `).all(userId);
}

function addConsent(userId, policyId, agreed) {
  const result = getDb().prepare(`
    INSERT INTO privacy_consents(user_id, policy_id, agreed, agreed_at)
    VALUES(?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, policy_id) DO UPDATE SET agreed = excluded.agreed, agreed_at = datetime('now')
  `).run(userId, policyId, agreed);
  return result.changes > 0;
}

function createReportJob(payload) {
  const result = getDb().prepare(`
    INSERT INTO report_jobs(job_type, status, requested_by, params, file_path, completed_at)
    VALUES(?, 'SUCCESS', ?, ?, ?, datetime('now'))
  `).run(payload.jobType, payload.requestedBy, JSON.stringify(payload.params || {}), payload.filePath);
  return getDb().prepare('SELECT * FROM report_jobs WHERE id = ?').get(Number(result.lastInsertRowid));
}

function findReportJob(id) {
  return getDb().prepare('SELECT * FROM report_jobs WHERE id = ?').get(id);
}

module.exports = {
  listDictionaries,
  replaceDictionaryItems,
  listSemesters,
  createSemester,
  updateSemester,
  listAnnouncements,
  findAnnouncement,
  createAnnouncement,
  updateAnnouncement,
  listUsers,
  setUserStatus,
  listRoles,
  findRoleByCode,
  createRole,
  updateRole,
  assignRole,
  listPrivacyPolicies,
  activePrivacyPolicy,
  createPrivacyPolicy,
  listConsents,
  addConsent,
  createReportJob,
  findReportJob
};
