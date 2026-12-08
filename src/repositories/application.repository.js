const { getDb } = require('../db');

const ACTIVE_STATUSES = ['PENDING_REVIEW', 'WAITLISTED', 'APPROVED', 'CONFIRMED'];

function findActiveByStudentAndRecruitment(studentId, recruitmentId) {
  const placeholders = ACTIVE_STATUSES.map(() => '?').join(',');
  return getDb().prepare(`
    SELECT * FROM applications
    WHERE student_id = ? AND recruitment_id = ? AND status IN (${placeholders})
    LIMIT 1
  `).get(studentId, recruitmentId, ...ACTIVE_STATUSES);
}

function findById(id) {
  return getDb().prepare(`
    SELECT a.*, s.user_id AS student_user_id, s.student_no, s.name AS student_name,
           s.college_code, s.major_code, s.grade, s.class_name,
           r.name AS recruitment_name, r.club_id, r.quota
    FROM applications a
    JOIN students s ON s.id = a.student_id
    JOIN recruitments r ON r.id = a.recruitment_id
    WHERE a.id = ?
  `).get(id);
}

function listMine(studentId, status) {
  const sql = `
    SELECT a.*, r.name AS recruitment_name, r.start_at, r.end_at, c.name AS club_name
    FROM applications a
    JOIN recruitments r ON r.id = a.recruitment_id
    JOIN clubs c ON c.id = r.club_id
    WHERE a.student_id = ?
    ${status ? 'AND a.status = ?' : ''}
    ORDER BY a.id DESC
  `;
  const params = status ? [studentId, status] : [studentId];
  return getDb().prepare(sql).all(...params);
}

function listForReview({ recruitmentId, status, keyword, collegeCode, grade, clubIds } = {}) {
  const where = [];
  const values = [];

  if (recruitmentId) {
    where.push('a.recruitment_id = ?');
    values.push(recruitmentId);
  }
  if (status) {
    where.push('a.status = ?');
    values.push(status);
  }
  if (keyword) {
    where.push('(s.name LIKE ? OR s.student_no LIKE ?)');
    values.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (collegeCode) {
    where.push('s.college_code = ?');
    values.push(collegeCode);
  }
  if (grade) {
    where.push('s.grade = ?');
    values.push(grade);
  }
  if (Array.isArray(clubIds)) {
    if (clubIds.length === 0) return [];
    where.push(`r.club_id IN (${clubIds.map(() => '?').join(',')})`);
    values.push(...clubIds);
  }

  return getDb().prepare(`
    SELECT a.id, a.application_no, a.status, a.submitted_at, a.reviewed_at, a.waitlist_rank,
           s.student_no, s.name AS student_name, s.college_code, s.grade, s.class_name,
           r.id AS recruitment_id, r.name AS recruitment_name, r.club_id, c.name AS club_name
    FROM applications a
    JOIN students s ON s.id = a.student_id
    JOIN recruitments r ON r.id = a.recruitment_id
    JOIN clubs c ON c.id = r.club_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY a.id DESC
  `).all(...values);
}

function create(payload) {
  const result = getDb().prepare(`
    INSERT INTO applications(
      application_no, student_id, recruitment_id, status, form_data, attachment_ids,
      consent_version, submitted_at, waitlist_rank, version
    ) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    payload.applicationNo,
    payload.studentId,
    payload.recruitmentId,
    payload.status,
    payload.formData,
    payload.attachmentIds,
    payload.consentVersion || null,
    payload.submittedAt || null,
    payload.waitlistRank ?? null
  );
  return findById(Number(result.lastInsertRowid));
}

function updateFormData(id, formData, expectedVersion) {
  const result = getDb().prepare(`
    UPDATE applications SET form_data = ?, version = version + 1, updated_at = datetime('now')
    WHERE id = ? AND version = ?
  `).run(formData, id, expectedVersion);
  return result.changes > 0 ? findById(id) : null;
}

function updateStatus(id, payload, expectedVersion) {
  const result = getDb().prepare(`
    UPDATE applications SET
      status = ?,
      reviewed_at = ?,
      reviewed_by = ?,
      reject_reason = ?,
      waitlist_rank = ?,
      confirmed_at = ?,
      version = version + 1,
      updated_at = datetime('now')
    WHERE id = ? AND version = ?
  `).run(
    payload.status,
    payload.reviewedAt || null,
    payload.reviewedBy || null,
    payload.rejectReason || null,
    payload.waitlistRank ?? null,
    payload.confirmedAt || null,
    id,
    expectedVersion
  );
  return result.changes > 0 ? findById(id) : null;
}

function addReviewLog(payload) {
  const result = getDb().prepare(`
    INSERT INTO review_logs(application_id, reviewer_id, action, comment, from_status, to_status)
    VALUES(?, ?, ?, ?, ?, ?)
  `).run(
    payload.applicationId,
    payload.reviewerId,
    payload.action,
    payload.comment || null,
    payload.fromStatus,
    payload.toStatus
  );
  return Number(result.lastInsertRowid);
}

function listReviewLogs(applicationId) {
  return getDb().prepare(`
    SELECT rl.*, u.display_name AS reviewer_name
    FROM review_logs rl JOIN users u ON u.id = rl.reviewer_id
    WHERE rl.application_id = ? ORDER BY rl.id DESC
  `).all(applicationId);
}

function nextWaitlistRank(recruitmentId) {
  const row = getDb().prepare(`
    SELECT COALESCE(MAX(waitlist_rank), 0) + 1 AS rank
    FROM applications WHERE recruitment_id = ? AND status = 'WAITLISTED'
  `).get(recruitmentId);
  return row.rank;
}

function findNextWaitlisted(recruitmentId) {
  return getDb().prepare(`
    SELECT * FROM applications
    WHERE recruitment_id = ? AND status = 'WAITLISTED'
    ORDER BY waitlist_rank ASC, id ASC LIMIT 1
  `).get(recruitmentId);
}

module.exports = {
  findActiveByStudentAndRecruitment,
  findById,
  listMine,
  listForReview,
  create,
  updateFormData,
  updateStatus,
  addReviewLog,
  listReviewLogs,
  nextWaitlistRank,
  findNextWaitlisted
};
