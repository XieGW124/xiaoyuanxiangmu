const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const API_BASE = process.env.API_BASE || 'http://localhost:3000/api/v1';
const WEB_URL = process.env.WEB_URL || 'http://localhost:8082/';
const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '..', 'data', 'campus.db');

let failed = false;

function check(stage, name, condition, detail) {
  const prefix = condition ? 'PASS' : 'FAIL';
  console.log(`${prefix} [${stage}] ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  if (!condition) failed = true;
}

async function call(method, endpoint, { userId = 3, body } = {}) {
  const response = await fetch(API_BASE + endpoint, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': String(userId)
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const payload = await response.json();
  if (!response.ok || payload.code !== 0) {
    throw new Error(`${method} ${endpoint} -> ${payload.code}: ${payload.message}`);
  }
  return payload.data;
}

function createStudent(db, label) {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const studentNo = `INT${suffix}`;
  const username = `int_user_${suffix}`;

  const userResult = db.prepare(`
    INSERT INTO users(username, display_name, phone, identity_verified)
    VALUES(?, ?, ?, 1)
  `).run(username, `${label}${suffix.slice(-4)}`, `139${suffix.slice(-9)}`);
  const userId = Number(userResult.lastInsertRowid);

  db.prepare(`
    INSERT INTO user_roles(user_id, role_id, data_scope) VALUES(?, 1, 'ALL')
  `).run(userId);

  const studentResult = db.prepare(`
    INSERT INTO students(user_id, student_no, name, college_code, major_code, grade, class_name, phone)
    VALUES(?, ?, ?, 'COL_INT', 'MAJOR_INT', '2026', '联调班', ?)
  `).run(userId, studentNo, `${label}同学`, `139${suffix.slice(-9)}`);

  return { userId, studentId: Number(studentResult.lastInsertRowid), studentNo };
}

function formSchema() {
  return {
    fields: [
      { key: 'reason', label: '报名理由', type: 'textarea', required: true, maxLength: 500 },
      { key: 'skill', label: '基础技能', type: 'select', required: false, options: ['零基础', 'Web', 'Python'] }
    ]
  };
}

function recruitmentPayload(semesterId, overrides = {}) {
  return {
    clubId: 1,
    semesterId,
    name: `联调招新-${Date.now()}`,
    description: '三阶段联调自动生成',
    startAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    quota: 1,
    needReview: true,
    allowWithdraw: true,
    allowModify: false,
    waitlistEnabled: true,
    formSchema: formSchema(),
    ...overrides
  };
}

async function createPublishedRecruitment(semesterId, overrides = {}) {
  const created = await call('POST', '/recruitments', {
    userId: 3,
    body: recruitmentPayload(semesterId, overrides)
  });
  await call('POST', `/recruitments/${created.id}/submit-review`, { userId: 2 });
  await call('POST', `/recruitments/${created.id}/review`, {
    userId: 3,
    body: { decision: 'APPROVE', comment: '联调自动审核通过' }
  });
  const published = await call('POST', `/recruitments/${created.id}/publish`, { userId: 2 });
  return published;
}

async function stageReadOnly() {
  const health = await call('GET', '/health', { userId: 1 });
  check('1-只读', '健康检查', health.status === 'UP', health.status);

  const me = await call('GET', '/auth/me', { userId: 1 });
  check('1-只读', '当前用户与角色', me.roles.includes('STU'), me.roles);

  const clubs = await call('GET', '/clubs', { userId: 1 });
  check('1-只读', '社团列表', clubs.length >= 1, clubs.length);

  const recruitments = await call('GET', '/recruitments', { userId: 1 });
  check('1-只读', '招新列表', recruitments.length >= 1, recruitments.length);

  const club = await call('GET', `/clubs/${clubs[0].id}`, { userId: 1 });
  check('1-只读', '社团详情', club.id === clubs[0].id, club.id);

  const recruitment = await call('GET', `/recruitments/${recruitments[0].id}`, { userId: 1 });
  check('1-只读', '招新详情', recruitment.id === recruitments[0].id, recruitment.id);

  const schema = await call('GET', `/recruitments/${recruitments[0].id}/form-schema`, { userId: 1 });
  check('1-只读', '报名表单配置', Array.isArray(schema.fields) && schema.fields.length > 0, schema.fields.length);

  const myApplications = await call('GET', '/applications/mine', { userId: 1 });
  check('1-只读', '我的报名', Array.isArray(myApplications), myApplications.length);

  const reviewList = await call('GET', '/review/applications', { userId: 2 });
  check('1-只读', '社团审核列表', Array.isArray(reviewList), reviewList.length);

  const notifications = await call('GET', '/notifications', { userId: 1 });
  check('1-只读', '通知列表', Array.isArray(notifications), notifications.length);

  const unread = await call('GET', '/notifications/unread-count', { userId: 1 });
  check('1-只读', '未读数量', typeof unread.count === 'number', unread.count);

  const overview = await call('GET', '/stats/overview', { userId: 3 });
  check('1-只读', '统计概览', typeof overview.applicationCount === 'number', overview.applicationCount);

  const semesters = await call('GET', '/semesters', { userId: 3 });
  check('1-只读', '学期列表', semesters.length >= 1, semesters.length);

  const webResponse = await fetch(WEB_URL);
  check('1-只读', 'HTML 前端可访问', webResponse.status === 200, webResponse.status);

  return semesters;
}

async function stagePublishAndApply(semesters) {
  const recruitment = await createPublishedRecruitment(semesters[0].id, {
    name: `联调发布报名-${Date.now()}`
  });
  check('2-发布报名', '创建并提交审核后发布', recruitment.status === 'REGISTRATION_OPEN', recruitment.status);

  const student = createStudent(db, '发布报名');
  const precheck = await call('POST', '/applications/precheck', {
    userId: student.userId,
    body: { recruitmentId: recruitment.id }
  });
  check('2-发布报名', '报名预校验', precheck.eligible === true, precheck);

  const application = await call('POST', '/applications', {
    userId: student.userId,
    body: {
      recruitmentId: recruitment.id,
      formData: { reason: '联调报名', skill: 'Web' },
      attachmentIds: [],
      consentVersion: 'v1.0'
    }
  });
  check('2-发布报名', '提交报名', application.status === 'PENDING_REVIEW', application.status);

  const reviewed = await call('POST', `/review/applications/${application.id}/decision`, {
    userId: 2,
    body: { decision: 'APPROVE', comment: '联调通过', version: application.version }
  });
  check('2-发布报名', '社团审核通过', reviewed.status === 'APPROVED', reviewed.status);

  const mine = await call('GET', '/applications/mine', { userId: student.userId });
  check('2-发布报名', '学生端状态同步', mine.some((item) => item.id === application.id && item.status === 'APPROVED'), mine.length);

  const notices = await call('GET', '/notifications', { userId: student.userId });
  check('2-发布报名', '审核结果通知', notices.some((item) => item.title.includes('通过')), notices.map((item) => item.title));
}

async function stageFullFlow(semesters) {
  const recruitment = await createPublishedRecruitment(semesters[0].id, {
    name: `联调完整流程-${Date.now()}`,
    needReview: false,
    waitlistEnabled: true
  });

  const first = createStudent(db, '完整流程A');
  const second = createStudent(db, '完整流程B');

  const firstApplication = await call('POST', '/applications', {
    userId: first.userId,
    body: {
      recruitmentId: recruitment.id,
      formData: { reason: '第一位报名', skill: 'Python' },
      attachmentIds: [],
      consentVersion: 'v1.0'
    }
  });
  check('3-完整流程', '无需审核自动通过', firstApplication.status === 'APPROVED', firstApplication.status);

  const secondApplication = await call('POST', '/applications', {
    userId: second.userId,
    body: {
      recruitmentId: recruitment.id,
      formData: { reason: '第二位报名', skill: 'Web' },
      attachmentIds: [],
      consentVersion: 'v1.0'
    }
  });
  check('3-完整流程', '满额后进入候补', secondApplication.status === 'WAITLISTED' && secondApplication.waitlist_rank === 1, {
    status: secondApplication.status,
    rank: secondApplication.waitlist_rank
  });

  await call('POST', `/applications/${firstApplication.id}/withdraw`, {
    userId: first.userId,
    body: { comment: '联调释放名额', version: firstApplication.version }
  });

  const mine = await call('GET', '/applications/mine', { userId: second.userId });
  const promoted = mine.find((item) => item.id === secondApplication.id);
  check('3-完整流程', '名额释放后自动递补', promoted && promoted.status === 'APPROVED', promoted && promoted.status);

  const notices = await call('GET', '/notifications', { userId: second.userId });
  check('3-完整流程', '递补通知生成', notices.some((item) => item.title.includes('递补')), notices.map((item) => item.title));

  const logs = await call('GET', `/review/applications/${secondApplication.id}/logs`, { userId: 2 });
  check('3-完整流程', '审核日志可追溯', Array.isArray(logs) && logs.length > 0, logs.length);
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON');

(async () => {
  console.log(`API_BASE=${API_BASE}`);
  console.log(`WEB_URL=${WEB_URL}`);
  console.log('\n=== 阶段 1：只读接口 ===');
  const semesters = await stageReadOnly();

  console.log('\n=== 阶段 2：发布/报名 ===');
  await stagePublishAndApply(semesters);

  console.log('\n=== 阶段 3：完整流程 ===');
  await stageFullFlow(semesters);

  console.log('\n=== 联调结果 ===');
  console.log(failed ? 'FAIL 存在失败项' : 'PASS 全部通过');
  db.close();
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error('FAIL 联调异常：', error.message);
  db.close();
  process.exit(1);
});
