const systemService = require('../services/system.service');
const { ok } = require('../http');

function dictionaries(req, res, ctx) {
  return ok(res, systemService.dictionaries(ctx, req.query.type));
}

function replaceDictionaryItems(req, res, ctx) {
  return ok(res, systemService.replaceDictionaryItems(ctx, req.params.type, req.body));
}

function semesters(req, res, ctx) {
  return ok(res, systemService.semesters(ctx));
}

function createSemester(req, res, ctx) {
  return ok(res, systemService.createSemester(ctx, req.body));
}

function updateSemester(req, res, ctx) {
  return ok(res, systemService.updateSemester(ctx, Number(req.params.id), req.body));
}

function announcements(req, res, ctx) {
  return ok(res, systemService.announcements(ctx, req.query.status));
}

function announcementDetail(req, res, ctx) {
  return ok(res, systemService.announcementDetail(ctx, Number(req.params.id)));
}

function createAnnouncement(req, res, ctx) {
  return ok(res, systemService.createAnnouncement(ctx, req.body));
}

function updateAnnouncement(req, res, ctx) {
  return ok(res, systemService.updateAnnouncement(ctx, Number(req.params.id), req.body));
}

function offlineAnnouncement(req, res, ctx) {
  return ok(res, systemService.offlineAnnouncement(ctx, Number(req.params.id)));
}

function users(req, res, ctx) {
  return ok(res, systemService.users(ctx));
}

function setUserStatus(req, res, ctx) {
  return ok(res, systemService.setUserStatus(ctx, Number(req.params.id), req.body));
}

function assignRole(req, res, ctx) {
  return ok(res, systemService.assignRole(ctx, Number(req.params.id), req.body));
}

function roles(req, res, ctx) {
  return ok(res, systemService.roles(ctx));
}

function createRole(req, res, ctx) {
  return ok(res, systemService.createRole(ctx, req.body));
}

function updateRole(req, res, ctx) {
  return ok(res, systemService.updateRole(ctx, Number(req.params.id), req.body));
}

function privacyPolicies(req, res, ctx) {
  return ok(res, systemService.privacyPolicies(ctx));
}

function createPrivacyPolicy(req, res, ctx) {
  return ok(res, systemService.createPrivacyPolicy(ctx, req.body));
}

function consents(req, res, ctx) {
  return ok(res, systemService.consents(ctx));
}

function addConsent(req, res, ctx) {
  return ok(res, systemService.addConsent(ctx, req.body));
}

function auditLogs(req, res, ctx) {
  return ok(res, systemService.auditLogs(ctx, req.query));
}

function exportLogs(req, res, ctx) {
  return ok(res, systemService.exportLogs(ctx));
}

function reportExport(req, res, ctx) {
  return ok(res, systemService.reportExport(ctx, req.body));
}

function reportStatus(req, res, ctx) {
  return ok(res, systemService.reportStatus(ctx, Number(req.params.jobId)));
}

function reportDownloadUrl(req, res, ctx) {
  return ok(res, systemService.reportDownloadUrl(ctx, Number(req.params.jobId)));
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
