const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function freshEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-club-test-'));

  for (const id of Object.keys(require.cache)) {
    const isProjectModule = id.startsWith(ROOT + path.sep) && !id.includes(`${path.sep}node_modules${path.sep}`);
    if (isProjectModule && id !== __filename) delete require.cache[id];
  }

  process.env.DB_PATH = path.join(dir, 'test.db');
  const dbModule = require('../src/db');
  const db = dbModule.getDb();

  return {
    db,
    applicationService: require('../src/services/application.service'),
    reviewService: require('../src/services/review.service'),
    clubService: require('../src/services/club.service'),
    userRepository: require('../src/repositories/user.repository'),
    applicationRepository: require('../src/repositories/application.repository'),
    notificationRepository: require('../src/repositories/notification.repository'),
    dispose() {
      try { db.close(); } catch {}
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}

function makeCtx(env, userId) {
  const user = env.userRepository.findById(userId);
  const roleRows = env.userRepository.getUserRoles(userId);
  return {
    userId,
    user,
    roles: roleRows.map((row) => row.code),
    dataScopes: roleRows.map((row) => row.data_scope),
    student: env.userRepository.findStudentByUserId(userId),
    ip: '127.0.0.1'
  };
}

function createStudent(env, studentNo, name) {
  const userResult = env.db.prepare(`
    INSERT INTO users(username, display_name, phone, identity_verified)
    VALUES(?, ?, ?, 1)
  `).run(studentNo, name, `139${String(Date.now()).slice(-8)}`);
  const userId = Number(userResult.lastInsertRowid);

  env.db.prepare(`
    INSERT INTO user_roles(user_id, role_id, data_scope) VALUES(?, 1, 'ALL')
  `).run(userId);

  const studentResult = env.db.prepare(`
    INSERT INTO students(user_id, student_no, name, college_code, grade, enrollment_status)
    VALUES(?, ?, ?, 'COL_TEST', '2026', 'NORMAL')
  `).run(userId, studentNo, name);
  return { userId, studentId: Number(studentResult.lastInsertRowid) };
}

function createRecruitment(env, overrides = {}) {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const startAt = overrides.startAt || new Date(Date.now() - 3600 * 1000).toISOString();
  const endAt = overrides.endAt || new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const formSchema = overrides.formSchema || {
    fields: [
      { key: 'reason', label: '报名理由', type: 'textarea', required: true, maxLength: 500 }
    ]
  };

  const result = env.db.prepare(`
    INSERT INTO recruitments(
      club_id, semester_id, name, start_at, end_at, quota, status, form_schema,
      need_review, allow_withdraw, allow_modify, waitlist_enabled, created_by
    ) VALUES(1, 1, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, 2)
  `).run(
    `测试活动-${suffix}`,
    startAt,
    endAt,
    overrides.quota ?? 10,
    overrides.status || 'REGISTRATION_OPEN',
    JSON.stringify(formSchema),
    overrides.needReview ?? 1,
    overrides.waitlistEnabled ?? 0
  );
  return Number(result.lastInsertRowid);
}

function createClub(env, name) {
  const result = env.db.prepare(`
    INSERT INTO clubs(name, category_code, college_code, intro, status, created_by)
    VALUES(?, 'CLUB_TEST', 'COL_TEST', '测试社团', 'ACTIVE', 3)
  `).run(name);
  return Number(result.lastInsertRowid);
}

function applicationPayload(recruitmentId, overrides = {}) {
  return {
    recruitmentId,
    formData: { reason: '希望参与社团活动' },
    attachmentIds: [],
    consentVersion: 'v1.0',
    ...overrides
  };
}

async function rejectsWithCode(fn, codes) {
  const expected = Array.isArray(codes) ? codes : [codes];
  await assert.rejects(async () => { fn(); }, (error) => {
    assert.ok(expected.includes(error.code), `期望错误码 ${expected.join('/')}，实际 ${error.code}：${error.message}`);
    return true;
  });
}

test('重复报名：同一学生对同一活动只能有一条有效报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const ctx = makeCtx(env, 1);
  const payload = applicationPayload(1);

  const first = env.applicationService.submit(ctx, payload, 'rule-duplicate-1');
  assert.equal(first.status, 'PENDING_REVIEW');

  await rejectsWithCode(
    () => env.applicationService.submit(ctx, payload, 'rule-duplicate-2'),
    409001
  );
});

test('幂等提交：相同 Idempotency-Key 不会产生多条报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const ctx = makeCtx(env, 1);
  const payload = applicationPayload(1);

  const first = env.applicationService.submit(ctx, payload, 'rule-idempotent');
  const second = env.applicationService.submit(ctx, payload, 'rule-idempotent');

  assert.equal(second.id, first.id);
  const count = env.db.prepare('SELECT COUNT(*) AS count FROM applications').get().count;
  assert.equal(count, 1);
});

test('名额规则：未启用候补时满额后拒绝新报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const recruitmentId = createRecruitment(env, { quota: 1, waitlistEnabled: 0, needReview: 0 });
  const second = createStudent(env, 'RULE-Q-002', '名额学生二');

  const first = env.applicationService.submit(
    makeCtx(env, 1),
    applicationPayload(recruitmentId),
    'rule-quota-1'
  );
  assert.equal(first.status, 'APPROVED');

  await rejectsWithCode(
    () => env.applicationService.submit(
      makeCtx(env, second.userId),
      applicationPayload(recruitmentId),
      'rule-quota-2'
    ),
    409002
  );
});

test('候补规则：满额且启用候补时进入候补并记录序号', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const recruitmentId = createRecruitment(env, { quota: 1, waitlistEnabled: 1, needReview: 0 });
  const second = createStudent(env, 'RULE-W-002', '候补学生二');

  env.applicationService.submit(makeCtx(env, 1), applicationPayload(recruitmentId), 'rule-waitlist-1');
  const waitlisted = env.applicationService.submit(
    makeCtx(env, second.userId),
    applicationPayload(recruitmentId),
    'rule-waitlist-2'
  );

  assert.equal(waitlisted.status, 'WAITLISTED');
  assert.equal(waitlisted.waitlist_rank, 1);
});

test('递补规则：已录取报名撤销后自动递补第一名候补', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const recruitmentId = createRecruitment(env, { quota: 1, waitlistEnabled: 1, needReview: 0 });
  const second = createStudent(env, 'RULE-P-002', '递补学生二');

  const approved = env.applicationService.submit(
    makeCtx(env, 1),
    applicationPayload(recruitmentId),
    'rule-promote-1'
  );
  const waitlisted = env.applicationService.submit(
    makeCtx(env, second.userId),
    applicationPayload(recruitmentId),
    'rule-promote-2'
  );

  env.applicationService.withdraw(makeCtx(env, 1), approved.id, { version: approved.version });

  const promoted = env.applicationRepository.findById(waitlisted.id);
  assert.equal(promoted.status, 'APPROVED');
  const notices = env.notificationRepository.list(second.userId);
  assert.ok(notices.some((item) => item.title.includes('递补')));
});

test('审核规则：拒绝报名时必须填写原因', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const application = env.applicationService.submit(makeCtx(env, 1), applicationPayload(1), 'rule-reject-reason');

  await rejectsWithCode(
    () => env.reviewService.decision(makeCtx(env, 2), application.id, {
      decision: 'REJECT',
      version: application.version
    }),
    400001
  );
});

test('并发规则：过期版本的重复审核被拦截', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const reviewerCtx = makeCtx(env, 2);
  const application = env.applicationService.submit(makeCtx(env, 1), applicationPayload(1), 'rule-version');

  const approved = env.reviewService.decision(reviewerCtx, application.id, {
    decision: 'APPROVE',
    comment: '符合要求',
    version: application.version
  });
  assert.equal(approved.status, 'APPROVED');

  await rejectsWithCode(
    () => env.reviewService.decision(reviewerCtx, application.id, {
      decision: 'APPROVE',
      version: application.version
    }),
    [409004, 409005]
  );
});

test('权限规则：学生不能审核报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const application = env.applicationService.submit(makeCtx(env, 1), applicationPayload(1), 'rule-permission');

  await rejectsWithCode(
    () => env.reviewService.decision(makeCtx(env, 1), application.id, {
      decision: 'APPROVE',
      version: application.version
    }),
    403002
  );
});

test('身份规则：未实名认证的学生不能报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  env.db.prepare('UPDATE users SET identity_verified = 0 WHERE id = 1').run();

  await rejectsWithCode(
    () => env.applicationService.submit(makeCtx(env, 1), applicationPayload(1), 'rule-identity'),
    422001
  );
});

test('学籍规则：学籍状态异常的学生不能报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  env.db.prepare(`UPDATE students SET enrollment_status = 'ABNORMAL' WHERE user_id = 1`).run();

  await rejectsWithCode(
    () => env.applicationService.submit(makeCtx(env, 1), applicationPayload(1), 'rule-enrollment'),
    422002
  );
});

test('时间规则：不在报名时间内不能提交报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const recruitmentId = createRecruitment(env, {
    startAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    endAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString()
  });

  await rejectsWithCode(
    () => env.applicationService.submit(makeCtx(env, 1), applicationPayload(recruitmentId), 'rule-time'),
    409003
  );
});

test('表单规则：必填字段缺失时拒绝提交', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());

  await rejectsWithCode(
    () => env.applicationService.submit(
      makeCtx(env, 1),
      applicationPayload(1, { formData: {} }),
      'rule-form-required'
    ),
    400001
  );
});

test('数据范围规则：社团管理员不能管理其他社团', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());
  const otherClubId = createClub(env, `其他社团-${Date.now()}`);

  await rejectsWithCode(
    () => env.clubService.update(makeCtx(env, 2), otherClubId, { intro: '越权修改' }),
    403002
  );
});

test('授权规则：未同意隐私政策不能提交报名', async (t) => {
  const env = freshEnv();
  t.after(() => env.dispose());

  await rejectsWithCode(
    () => env.applicationService.submit(
      makeCtx(env, 1),
      applicationPayload(1, { consentVersion: undefined }),
      'rule-consent'
    ),
    400001
  );
});
