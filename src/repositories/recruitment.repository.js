const { getDb } = require('../db');

function list({ keyword, clubId, semesterId, status, clubIds } = {}) {
  const where = [];
  const values = [];

  if (keyword) {
    where.push('(r.name LIKE ? OR r.description LIKE ?)');
    values.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (clubId) {
    where.push('r.club_id = ?');
    values.push(clubId);
  }
  if (semesterId) {
    where.push('r.semester_id = ?');
    values.push(semesterId);
  }
  if (status) {
    where.push('r.status = ?');
    values.push(status);
  }
  if (Array.isArray(clubIds)) {
    if (clubIds.length === 0) return [];
    where.push(`r.club_id IN (${clubIds.map(() => '?').join(',')})`);
    values.push(...clubIds);
  }

  return getDb().prepare(`
    SELECT r.*, c.name AS club_name, s.name AS semester_name
    FROM recruitments r
    JOIN clubs c ON c.id = r.club_id
    JOIN semesters s ON s.id = r.semester_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY r.id DESC
  `).all(...values);
}

function findById(id) {
  return getDb().prepare(`
    SELECT r.*, c.name AS club_name, s.name AS semester_name
    FROM recruitments r
    JOIN clubs c ON c.id = r.club_id
    JOIN semesters s ON s.id = r.semester_id
    WHERE r.id = ?
  `).get(id);
}

function create(payload) {
  const result = getDb().prepare(`
    INSERT INTO recruitments(
      club_id, semester_id, name, description, start_at, end_at, quota, status,
      form_schema, need_review, allow_withdraw, allow_modify, waitlist_enabled, created_by
    ) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.clubId,
    payload.semesterId,
    payload.name,
    payload.description || null,
    payload.startAt,
    payload.endAt,
    payload.quota,
    payload.status || 'DRAFT',
    payload.formSchema || '{"fields":[]}',
    payload.needReview ?? 1,
    payload.allowWithdraw ?? 1,
    payload.allowModify ?? 0,
    payload.waitlistEnabled ?? 0,
    payload.createdBy
  );
  return findById(Number(result.lastInsertRowid));
}

function update(id, payload, expectedVersion) {
  const allowed = {
    name: 'name',
    description: 'description',
    startAt: 'start_at',
    endAt: 'end_at',
    quota: 'quota',
    needReview: 'need_review',
    allowWithdraw: 'allow_withdraw',
    allowModify: 'allow_modify',
    waitlistEnabled: 'waitlist_enabled'
  };
  const fields = [];
  const values = [];

  for (const [key, column] of Object.entries(allowed)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key]);
    }
  }
  if (fields.length === 0) return findById(id);

  fields.push('version = version + 1');
  const versionWhere = expectedVersion === undefined ? '' : ' AND version = ?';
  values.push(id);
  if (expectedVersion !== undefined) values.push(expectedVersion);

  const result = getDb().prepare(`
    UPDATE recruitments SET ${fields.join(', ')}, updated_at = datetime('now')
    WHERE id = ?${versionWhere}
  `).run(...values);

  if (result.changes === 0) return null;
  return findById(id);
}

function setStatus(id, status, extra = {}) {
  const fields = ['status = ?', 'version = version + 1'];
  const values = [status];
  if (extra.reviewComment !== undefined) {
    fields.push('review_comment = ?');
    values.push(extra.reviewComment);
  }
  if (extra.reviewedBy !== undefined) {
    fields.push('reviewed_by = ?');
    values.push(extra.reviewedBy);
  }
  values.push(id);
  getDb().prepare(`
    UPDATE recruitments SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?
  `).run(...values);
  return findById(id);
}

function updateFormSchema(id, formSchema) {
  getDb().prepare(`
    UPDATE recruitments SET form_schema = ?, version = version + 1, updated_at = datetime('now')
    WHERE id = ?
  `).run(formSchema, id);
  return findById(id);
}

function countApproved(recruitmentId) {
  return getDb().prepare(`
    SELECT COUNT(*) AS count FROM applications
    WHERE recruitment_id = ? AND status IN ('APPROVED', 'CONFIRMED')
  `).get(recruitmentId).count;
}

function countByStatus(recruitmentId, status) {
  return getDb().prepare(`
    SELECT COUNT(*) AS count FROM applications WHERE recruitment_id = ? AND status = ?
  `).get(recruitmentId, status).count;
}

module.exports = {
  list,
  findById,
  create,
  update,
  setStatus,
  updateFormSchema,
  countApproved,
  countByStatus
};
