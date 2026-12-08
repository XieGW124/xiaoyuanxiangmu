const { getDb } = require('../db');

function list({ keyword, categoryCode, collegeCode, status } = {}) {
  const where = [];
  const values = [];

  if (keyword) {
    where.push('(name LIKE ? OR intro LIKE ?)');
    values.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (categoryCode) {
    where.push('category_code = ?');
    values.push(categoryCode);
  }
  if (collegeCode) {
    where.push('college_code = ?');
    values.push(collegeCode);
  }
  if (status) {
    where.push('status = ?');
    values.push(status);
  }

  const sql = `
    SELECT id, name, category_code, college_code, intro, logo_url, contact_phone,
           status, created_by, created_at, updated_at
    FROM clubs
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY id DESC
  `;
  return getDb().prepare(sql).all(...values);
}

function findById(id) {
  return getDb().prepare('SELECT * FROM clubs WHERE id = ?').get(id);
}

function create(payload) {
  const result = getDb().prepare(`
    INSERT INTO clubs(name, category_code, college_code, intro, logo_url, contact_phone, status, created_by)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.name,
    payload.categoryCode || null,
    payload.collegeCode || null,
    payload.intro || null,
    payload.logoUrl || null,
    payload.contactPhone || null,
    payload.status || 'DRAFT',
    payload.createdBy
  );
  return findById(Number(result.lastInsertRowid));
}

function update(id, payload) {
  const allowed = {
    name: 'name',
    categoryCode: 'category_code',
    collegeCode: 'college_code',
    intro: 'intro',
    logoUrl: 'logo_url',
    contactPhone: 'contact_phone'
  };
  const fields = [];
  const values = [];

  for (const [key, column] of Object.entries(allowed)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key]);
    }
  }
  if (fields.length > 0) {
    values.push(id);
    getDb().prepare(`UPDATE clubs SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...values);
  }
  return findById(id);
}

function setStatus(id, status) {
  getDb().prepare(`UPDATE clubs SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, id);
  return findById(id);
}

function listMembers(clubId) {
  return getDb().prepare(`
    SELECT cm.id, cm.club_id, cm.user_id, cm.role_in_club, cm.status,
           u.username, u.display_name, u.phone
    FROM club_members cm
    JOIN users u ON u.id = cm.user_id
    WHERE cm.club_id = ? AND cm.status = 'ACTIVE'
    ORDER BY cm.id
  `).all(clubId);
}

function addMember(clubId, userId, roleInClub) {
  const result = getDb().prepare(`
    INSERT INTO club_members(club_id, user_id, role_in_club, status)
    VALUES(?, ?, ?, 'ACTIVE')
    ON CONFLICT(club_id, user_id, role_in_club) DO UPDATE SET status = 'ACTIVE'
  `).run(clubId, userId, roleInClub);
  return result.changes;
}

function removeMember(clubId, userId, roleInClub) {
  return getDb().prepare(`
    UPDATE club_members SET status = 'REMOVED'
    WHERE club_id = ? AND user_id = ? AND role_in_club = ?
  `).run(clubId, userId, roleInClub).changes;
}

function hasActiveMember(clubId, userId, roleInClub) {
  return Boolean(getDb().prepare(`
    SELECT 1 FROM club_members
    WHERE club_id = ? AND user_id = ? AND role_in_club = ? AND status = 'ACTIVE'
    LIMIT 1
  `).get(clubId, userId, roleInClub));
}

function listManagedClubIds(userId) {
  return getDb().prepare(`
    SELECT DISTINCT club_id
    FROM club_members
    WHERE user_id = ? AND status = 'ACTIVE' AND role_in_club IN ('ADMIN', 'REVIEWER')
    ORDER BY club_id
  `).all(userId).map((row) => row.club_id);
}

module.exports = {
  list,
  findById,
  create,
  update,
  setStatus,
  listMembers,
  addMember,
  removeMember,
  hasActiveMember,
  listManagedClubIds
};
