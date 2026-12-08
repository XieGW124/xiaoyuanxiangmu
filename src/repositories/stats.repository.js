const { getDb } = require('../db');

function overview() {
  const db = getDb();
  return {
    clubCount: db.prepare(`SELECT COUNT(*) AS count FROM clubs WHERE status = 'ACTIVE'`).get().count,
    recruitmentCount: db.prepare(`SELECT COUNT(*) AS count FROM recruitments`).get().count,
    openRecruitmentCount: db.prepare(`
      SELECT COUNT(*) AS count FROM recruitments WHERE status = 'REGISTRATION_OPEN'
    `).get().count,
    applicationCount: db.prepare(`
      SELECT COUNT(*) AS count FROM applications WHERE status <> 'DRAFT'
    `).get().count,
    approvedCount: db.prepare(`
      SELECT COUNT(*) AS count FROM applications WHERE status IN ('APPROVED', 'CONFIRMED')
    `).get().count,
    pendingReviewCount: db.prepare(`
      SELECT COUNT(*) AS count FROM applications WHERE status = 'PENDING_REVIEW'
    `).get().count
  };
}

module.exports = { overview };
