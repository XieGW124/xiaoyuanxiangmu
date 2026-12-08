const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'data', 'campus.db');
const SCHEMA_PATH = path.join(ROOT, 'sql', 'schema.sql');

let instance = null;

function getDb() {
  if (instance) return instance;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  seed(db);
  instance = db;
  return instance;
}

function seed(db) {
  const count = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (count > 0) return;

  db.exec('BEGIN');
  try {
    const insertRole = db.prepare('INSERT INTO roles(code, name) VALUES(?, ?)');
    insertRole.run('STU', '学生');
    insertRole.run('CLUB_ADMIN', '社团管理员');
    insertRole.run('UNI_ADMIN', '校级管理员');
    insertRole.run('SYS_ADMIN', '系统管理员');

    const insertUser = db.prepare(`
      INSERT INTO users(username, display_name, phone, email, identity_verified)
      VALUES(?, ?, ?, ?, 1)
    `);
    insertUser.run('20260001', '张三', '13800000001', 'zhangsan@example.edu');
    insertUser.run('club_admin_1', '李社团', '13800000002', 'club@example.edu');
    insertUser.run('uni_admin', '校管理员', '13800000003', 'admin@example.edu');

    const insertUserRole = db.prepare('INSERT INTO user_roles(user_id, role_id, data_scope) VALUES(?, ?, ?)');
    insertUserRole.run(1, 1, 'ALL');
    insertUserRole.run(2, 2, 'CLUB:1');
    insertUserRole.run(3, 3, 'ALL');

    db.prepare(`
      INSERT INTO students(user_id, student_no, name, college_code, major_code, grade, class_name, phone, email)
      VALUES(1, '20260001', '张三', 'COL_COMPUTER', 'MAJOR_CS', '2026', '计科1班', '13800000001', 'zhangsan@example.edu')
    `).run();

    db.prepare(`INSERT INTO semesters(name, start_date, end_date, status) VALUES(?, ?, ?, ?)`)
      .run('2026-2027-1', '2026-09-01', '2027-01-31', 'ACTIVE');

    db.prepare(`
      INSERT INTO clubs(name, category_code, college_code, intro, contact_phone, status, created_by)
      VALUES(?, ?, ?, ?, ?, 'ACTIVE', 3)
    `).run('计算机协会', 'CLUB_TECH', 'COL_COMPUTER', '聚焦编程、算法与项目实践。', '13800000002');

    db.prepare(`
      INSERT INTO club_members(club_id, user_id, role_in_club, status) VALUES(1, 2, 'ADMIN', 'ACTIVE')
    `).run();

    const now = new Date();
    const startAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const endAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO recruitments(
        club_id, semester_id, name, description, start_at, end_at, quota, status, form_schema,
        need_review, allow_withdraw, allow_modify, waitlist_enabled, created_by
      ) VALUES(1, 1, '2026 秋季招新', '欢迎加入计算机协会。', ?, ?, 2, 'REGISTRATION_OPEN', ?, 1, 1, 0, 1, 2)
    `).run(
      startAt,
      endAt,
      JSON.stringify({
        fields: [
          { key: 'reason', label: '报名理由', type: 'textarea', required: true, maxLength: 500 },
          { key: 'skill', label: '基础技能', type: 'select', required: false, options: ['零基础', 'Python', 'Java', 'Web'] }
        ]
      })
    );

    db.prepare(`
      INSERT INTO privacy_policies(version, content, status, effective_at)
      VALUES('v1.0', '本系统仅采集报名所需信息，不用于其他用途。', 'ACTIVE', datetime('now'))
    `).run();

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { getDb, DB_PATH };
