const systemRepository = require('../repositories/system.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');
const { requireFields } = require('../utils/validate');

function audit(ctx, module, action, targetId, detail) {
  auditRepository.append({
    userId: ctx.userId,
    module,
    action,
    targetType: module.toUpperCase(),
    targetId: targetId || null,
    detail,
    ip: ctx.ip
  });
}

function dictionaries(ctx, type) {
  return systemRepository.listDictionaries(type);
}

function replaceDictionaryItems(ctx, type, payload) {
  permission.assertAdmin(ctx);
  if (!type) throw Errors.badRequest('字典类型必填');
  const items = payload.items;
  if (!Array.isArray(items)) throw Errors.badRequest('items 必须是数组');
  for (const item of items) {
    requireFields(item || {}, ['code', 'name']);
  }

  const result = systemRepository.replaceDictionaryItems(type, items);
  audit(ctx, 'dictionary', 'REPLACE', null, { type, count: items.length });
  return result;
}

function semesters(ctx) {
  return systemRepository.listSemesters();
}

function createSemester(ctx, payload) {
  permission.assertAdmin(ctx);
  requireFields(payload, ['name', 'startDate', 'endDate']);
  if (new Date(payload.endDate) <= new Date(payload.startDate)) {
    throw Errors.badRequest('endDate 必须晚于 startDate');
  }
  const status = payload.status || 'UPCOMING';
  if (!['UPCOMING', 'ACTIVE', 'CLOSED'].includes(status)) throw Errors.badRequest('学期状态不合法');

  const created = systemRepository.createSemester({ ...payload, status });
  audit(ctx, 'semester', 'CREATE', created.id, { name: created.name });
  return created;
}

function updateSemester(ctx, id, payload) {
  permission.assertAdmin(ctx);
  if (!systemRepository.listSemesters().some((item) => item.id === Number(id))) {
    throw Errors.notFound('学期不存在');
  }
  const updated = systemRepository.updateSemester(Number(id), payload);
  audit(ctx, 'semester', 'UPDATE', Number(id), payload);
  return updated;
}

function announcements(ctx, status) {
  if (permission.isAdmin(ctx)) return systemRepository.listAnnouncements(status);
  return systemRepository.listAnnouncements('PUBLISHED');
}

function announcementDetail(ctx, id) {
  const item = systemRepository.findAnnouncement(Number(id));
  if (!item) throw Errors.notFound('公告不存在');
  if (item.status !== 'PUBLISHED' && !permission.isAdmin(ctx)) throw Errors.forbidden('公告暂不可见');
  return item;
}

function createAnnouncement(ctx, payload) {
  permission.assertAdmin(ctx);
  requireFields(payload, ['title', 'content']);
  const status = payload.status || 'DRAFT';
  if (!['DRAFT', 'PUBLISHED', 'OFFLINE'].includes(status)) throw Errors.badRequest('公告状态不合法');

  const created = systemRepository.createAnnouncement({
    title: payload.title,
    content: payload.content,
    status,
    createdBy: ctx.userId
  });
  audit(ctx, 'announcement', 'CREATE', created.id, { title: created.title });
  return created;
}

function updateAnnouncement(ctx, id, payload) {
  permission.assertAdmin(ctx);
  if (!systemRepository.findAnnouncement(Number(id))) throw Errors.notFound('公告不存在');
  if (payload.status && !['DRAFT', 'PUBLISHED', 'OFFLINE'].includes(payload.status)) {
    throw Errors.badRequest('公告状态不合法');
  }
  const updated = systemRepository.updateAnnouncement(Number(id), payload);
  audit(ctx, 'announcement', 'UPDATE', Number(id), payload);
  return updated;
}

function offlineAnnouncement(ctx, id) {
  permission.assertAdmin(ctx);
  if (!systemRepository.findAnnouncement(Number(id))) throw Errors.notFound('公告不存在');
  const updated = systemRepository.updateAnnouncement(Number(id), { status: 'OFFLINE' });
  audit(ctx, 'announcement', 'OFFLINE', Number(id), {});
  return updated;
}

function users(ctx) {
  permission.assertAdmin(ctx);
  return systemRepository.listUsers();
}

function setUserStatus(ctx, id, payload) {
  permission.assertAdmin(ctx);
  const target = Number(id);
  if (target === ctx.userId) throw Errors.badRequest('不能停用自己的账号');
  const status = String(payload.status || '').toUpperCase();
  if (!['ACTIVE', 'DISABLED'].includes(status)) throw Errors.badRequest('状态必须为 ACTIVE 或 DISABLED');

  const updated = systemRepository.setUserStatus(target, status);
  if (!updated) throw Errors.notFound('用户不存在');
  audit(ctx, 'user', 'SET_STATUS', target, { status });
  return updated;
}

function assignRole(ctx, id, payload) {
  permission.assertAdmin(ctx);
  if (!payload.roleCode) throw Errors.badRequest('roleCode 必填');
  const role = systemRepository.findRoleByCode(payload.roleCode);
  if (!role) throw Errors.notFound('角色不存在');

  const target = Number(id);
  systemRepository.assignRole(target, role.id);
  audit(ctx, 'user', 'ASSIGN_ROLE', target, { roleCode: role.code });
  return { userId: target, roleCode: role.code };
}

function roles(ctx) {
  permission.assertAdmin(ctx);
  return systemRepository.listRoles();
}

function createRole(ctx, payload) {
  permission.assertAdmin(ctx);
  requireFields(payload, ['code', 'name']);
  if (systemRepository.findRoleByCode(payload.code)) throw Errors.badRequest('角色编码已存在');

  const created = systemRepository.createRole(payload);
  audit(ctx, 'role', 'CREATE', created.id, { code: created.code });
  return created;
}

function updateRole(ctx, id, payload) {
  permission.assertAdmin(ctx);
  const updated = systemRepository.updateRole(Number(id), payload);
  if (!updated) throw Errors.notFound('角色不存在');
  audit(ctx, 'role', 'UPDATE', Number(id), payload);
  return updated;
}

function privacyPolicies(ctx) {
  permission.assertAdmin(ctx);
  return systemRepository.listPrivacyPolicies();
}

function createPrivacyPolicy(ctx, payload) {
  permission.assertAdmin(ctx);
  requireFields(payload, ['version', 'content']);
  const status = payload.status || 'DRAFT';
  if (!['DRAFT', 'ACTIVE', 'ARCHIVED'].includes(status)) throw Errors.badRequest('政策状态不合法');

  const created = systemRepository.createPrivacyPolicy({ ...payload, status });
  audit(ctx, 'privacy', 'CREATE_POLICY', created.id, { version: created.version });
  return created;
}

function consents(ctx) {
  return systemRepository.listConsents(ctx.userId);
}

function addConsent(ctx, payload) {
  const policy = payload.policyId
    ? systemRepository.listPrivacyPolicies().find((item) => item.id === Number(payload.policyId))
    : systemRepository.activePrivacyPolicy();
  if (!policy) throw Errors.notFound('隐私政策不存在');
  if (policy.status !== 'ACTIVE') throw Errors.invalidStatus('隐私政策未生效');

  const agreed = payload.agreed === undefined ? true : Boolean(payload.agreed);
  systemRepository.addConsent(ctx.userId, policy.id, agreed ? 1 : 0);
  audit(ctx, 'privacy', 'CONSENT', policy.id, { agreed, version: policy.version });
  return { policyId: policy.id, version: policy.version, agreed };
}

function auditLogs(ctx, query) {
  permission.assertAdmin(ctx);
  return auditRepository.list({
    module: query.module,
    userId: query.userId ? Number(query.userId) : undefined,
    result: query.result
  });
}

function exportLogs(ctx) {
  permission.assertAdmin(ctx);
  return auditRepository.list({ module: 'export' });
}

function reportExport(ctx, payload) {
  permission.assertAdmin(ctx);
  const jobType = payload.jobType || 'APPLICATION_EXPORT';
  const filePath = `reports/${jobType}-${Date.now()}.xlsx`;
  const job = systemRepository.createReportJob({
    jobType,
    requestedBy: ctx.userId,
    params: payload.params || {},
    filePath
  });
  audit(ctx, 'export', 'CREATE_JOB', job.id, { jobType, params: payload.params || {} });
  return job;
}

function reportStatus(ctx, jobId) {
  permission.assertAdmin(ctx);
  const job = systemRepository.findReportJob(Number(jobId));
  if (!job) throw Errors.notFound('报表任务不存在');
  return job;
}

function reportDownloadUrl(ctx, jobId) {
  const job = reportStatus(ctx, jobId);
  if (job.status !== 'SUCCESS') throw Errors.invalidStatus('报表尚未生成完成');
  return { jobId: job.id, url: `/api/v1/files/reports/${job.id}`, expiresIn: 300 };
}

module.exports = {
  dictionaries,
  replaceDictionaryItems,
  semesters,
  createSemester,
  updateSemester,
  announcements,
  announcementDetail,
  createAnnouncement,
  updateAnnouncement,
  offlineAnnouncement,
  users,
  setUserStatus,
  assignRole,
  roles,
  createRole,
  updateRole,
  privacyPolicies,
  createPrivacyPolicy,
  consents,
  addConsent,
  auditLogs,
  exportLogs,
  reportExport,
  reportStatus,
  reportDownloadUrl
};
