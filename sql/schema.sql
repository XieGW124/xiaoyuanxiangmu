PRAGMA foreign_keys = ON;

-- 用户
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISABLED')),
  identity_verified INTEGER NOT NULL DEFAULT 0 CHECK (identity_verified IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 角色
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 用户角色（data_scope 用于社团数据范围，例如 CLUB:12 或 ALL）
CREATE TABLE IF NOT EXISTS user_roles (
  user_id INTEGER NOT NULL,
  role_id INTEGER NOT NULL,
  data_scope TEXT NOT NULL DEFAULT 'ALL',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 学生档案
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  student_no TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  college_code TEXT,
  major_code TEXT,
  grade TEXT,
  class_name TEXT,
  phone TEXT,
  email TEXT,
  enrollment_status TEXT NOT NULL DEFAULT 'NORMAL'
    CHECK (enrollment_status IN ('NORMAL', 'ABNORMAL', 'GRADUATED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 通用字典（学院、专业、年级、社团类别等）
CREATE TABLE IF NOT EXISTS dictionaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISABLED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (type, code)
);

-- 学期
CREATE TABLE IF NOT EXISTS semesters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'UPCOMING'
    CHECK (status IN ('UPCOMING', 'ACTIVE', 'CLOSED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 社团
CREATE TABLE IF NOT EXISTS clubs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category_code TEXT,
  college_code TEXT,
  intro TEXT,
  logo_url TEXT,
  contact_phone TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'DISABLED')),
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 社团成员/管理员
CREATE TABLE IF NOT EXISTS club_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  role_in_club TEXT NOT NULL CHECK (role_in_club IN ('ADMIN', 'REVIEWER', 'MEMBER')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REMOVED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (club_id, user_id, role_in_club),
  FOREIGN KEY (club_id) REFERENCES clubs(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 招新活动
CREATE TABLE IF NOT EXISTS recruitments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_id INTEGER NOT NULL,
  semester_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  quota INTEGER NOT NULL CHECK (quota > 0),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN (
      'DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REGISTRATION_OPEN',
      'PAUSED', 'REGISTRATION_CLOSED', 'REVIEWING', 'ARCHIVED', 'REJECTED'
    )),
  form_schema TEXT NOT NULL DEFAULT '{"fields":[]}',
  need_review INTEGER NOT NULL DEFAULT 1 CHECK (need_review IN (0, 1)),
  allow_withdraw INTEGER NOT NULL DEFAULT 1 CHECK (allow_withdraw IN (0, 1)),
  allow_modify INTEGER NOT NULL DEFAULT 0 CHECK (allow_modify IN (0, 1)),
  waitlist_enabled INTEGER NOT NULL DEFAULT 0 CHECK (waitlist_enabled IN (0, 1)),
  review_comment TEXT,
  reviewed_by INTEGER,
  created_by INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (club_id) REFERENCES clubs(id),
  FOREIGN KEY (semester_id) REFERENCES semesters(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id),
  CHECK (end_at > start_at)
);

-- 报名记录
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_no TEXT NOT NULL UNIQUE,
  student_id INTEGER NOT NULL,
  recruitment_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW'
    CHECK (status IN (
      'DRAFT', 'PENDING_REVIEW', 'WAITLISTED', 'APPROVED',
      'REJECTED', 'WITHDRAWN', 'CONFIRMED', 'EXPIRED'
    )),
  form_data TEXT NOT NULL DEFAULT '{}',
  attachment_ids TEXT NOT NULL DEFAULT '[]',
  consent_version TEXT,
  submitted_at TEXT,
  reviewed_at TEXT,
  reviewed_by INTEGER,
  reject_reason TEXT,
  waitlist_rank INTEGER,
  confirmed_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (recruitment_id) REFERENCES recruitments(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- 同一学生对同一活动只允许一条有效报名；草稿/撤销/拒绝/失效可重新报名
CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_active_unique
  ON applications(student_id, recruitment_id)
  WHERE status NOT IN ('DRAFT', 'WITHDRAWN', 'REJECTED', 'EXPIRED');

-- 审核记录
CREATE TABLE IF NOT EXISTS review_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL,
  reviewer_id INTEGER NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('APPROVE', 'REJECT', 'WAITLIST', 'PROMOTE', 'WITHDRAW', 'CONFIRM')),
  comment TEXT,
  from_status TEXT NOT NULL,
  to_status TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (application_id) REFERENCES applications(id),
  FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- 消息通知
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'IN_APP',
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'READ')),
  read_at TEXT,
  related_type TEXT,
  related_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 审计日志
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id INTEGER,
  detail TEXT,
  ip TEXT,
  result TEXT NOT NULL DEFAULT 'SUCCESS' CHECK (result IN ('SUCCESS', 'FAIL')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 文件资产
CREATE TABLE IF NOT EXISTS file_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL UNIQUE,
  mime_type TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  uploader_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DELETED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (uploader_id) REFERENCES users(id)
);

-- 公告
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'OFFLINE')),
  published_at TEXT,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 隐私政策
CREATE TABLE IF NOT EXISTS privacy_policies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'ARCHIVED')),
  effective_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 隐私授权记录
CREATE TABLE IF NOT EXISTS privacy_consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  policy_id INTEGER NOT NULL,
  agreed INTEGER NOT NULL CHECK (agreed IN (0, 1)),
  agreed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, policy_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (policy_id) REFERENCES privacy_policies(id)
);

-- 异步报表任务
CREATE TABLE IF NOT EXISTS report_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROCESSING'
    CHECK (status IN ('PROCESSING', 'SUCCESS', 'FAILED')),
  requested_by INTEGER NOT NULL,
  params TEXT NOT NULL DEFAULT '{}',
  file_path TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  FOREIGN KEY (requested_by) REFERENCES users(id)
);

-- 常用查询索引
CREATE INDEX IF NOT EXISTS idx_clubs_status ON clubs(status);
CREATE INDEX IF NOT EXISTS idx_recruitments_club_status ON recruitments(club_id, status);
CREATE INDEX IF NOT EXISTS idx_recruitments_time ON recruitments(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_applications_recruitment_status ON applications(recruitment_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON notifications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_time ON audit_logs(user_id, created_at);
