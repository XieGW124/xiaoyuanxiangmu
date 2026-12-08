const auth = require('./controllers/auth.controller');
const club = require('./controllers/club.controller');
const recruitment = require('./controllers/recruitment.controller');
const application = require('./controllers/application.controller');
const review = require('./controllers/review.controller');
const notification = require('./controllers/notification.controller');
const profile = require('./controllers/profile.controller');
const stats = require('./controllers/stats.controller');
const system = require('./controllers/system.controller');
const file = require('./controllers/file.controller');
const { ok } = require('./http');

function compile(path) {
  const keys = [];
  const pattern = path.split('/').map((segment) => {
    if (segment.startsWith(':')) {
      keys.push(segment.slice(1));
      return '([^/]+)';
    }
    return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('/');
  return { regex: new RegExp(`^${pattern}/?$`), keys };
}

function route(method, path, handler, options = {}) {
  return { method, path, handler, options, ...compile(path) };
}

function health(req, res) {
  return ok(res, { status: 'UP', time: new Date().toISOString() });
}

const routes = [
  route('GET', '/api/v1/health', health, { public: true }),
  route('GET', '/api/v1/auth/me', auth.me),

  route('GET', '/api/v1/clubs', club.list),
  route('POST', '/api/v1/clubs', club.create),
  route('GET', '/api/v1/clubs/:id', club.detail),
  route('PUT', '/api/v1/clubs/:id', club.update),
  route('POST', '/api/v1/clubs/:id/submit-review', club.submitReview),
  route('POST', '/api/v1/clubs/:id/review', club.review),
  route('PUT', '/api/v1/clubs/:id/status', club.setStatus),
  route('GET', '/api/v1/clubs/:id/members', club.listMembers),
  route('POST', '/api/v1/clubs/:id/members', club.addMember),
  route('DELETE', '/api/v1/clubs/:id/members/:userId', club.removeMember),

  route('GET', '/api/v1/recruitments', recruitment.list),
  route('POST', '/api/v1/recruitments', recruitment.create),
  route('GET', '/api/v1/recruitments/mine', recruitment.mine),
  route('GET', '/api/v1/recruitments/:id', recruitment.detail),
  route('PUT', '/api/v1/recruitments/:id', recruitment.update),
  route('GET', '/api/v1/recruitments/:id/form-schema', recruitment.getFormSchema),
  route('PUT', '/api/v1/recruitments/:id/form-schema', recruitment.updateFormSchema),
  route('POST', '/api/v1/recruitments/:id/submit-review', recruitment.submitReview),
  route('POST', '/api/v1/recruitments/:id/review', recruitment.review),
  route('POST', '/api/v1/recruitments/:id/publish', recruitment.publish),
  route('POST', '/api/v1/recruitments/:id/pause', recruitment.pause),
  route('POST', '/api/v1/recruitments/:id/resume', recruitment.resume),
  route('POST', '/api/v1/recruitments/:id/end', recruitment.end),

  route('GET', '/api/v1/applications/mine', application.listMine),
  route('POST', '/api/v1/applications/precheck', application.precheck),
  route('POST', '/api/v1/applications', application.submit),
  route('GET', '/api/v1/applications/:id', application.detail),
  route('PUT', '/api/v1/applications/:id', application.modify),
  route('POST', '/api/v1/applications/:id/withdraw', application.withdraw),
  route('POST', '/api/v1/applications/:id/confirm', application.confirm),

  route('GET', '/api/v1/review/applications', review.list),
  route('GET', '/api/v1/review/applications/export', review.exportList),
  route('GET', '/api/v1/review/applications/:id', review.detail),
  route('GET', '/api/v1/review/applications/:id/logs', review.logs),
  route('POST', '/api/v1/review/applications/:id/decision', review.decision),
  route('POST', '/api/v1/review/applications/:id/waitlist', review.waitlist),
  route('POST', '/api/v1/review/applications/:id/promote', review.promote),

  route('GET', '/api/v1/notifications', notification.list),
  route('GET', '/api/v1/notifications/unread-count', notification.unreadCount),
  route('PUT', '/api/v1/notifications/read-all', notification.markAllRead),
  route('PUT', '/api/v1/notifications/:id/read', notification.markRead),

  route('GET', '/api/v1/users/me', profile.get),
  route('PUT', '/api/v1/users/me', profile.update),
  route('GET', '/api/v1/users/me/consents', system.consents),
  route('POST', '/api/v1/users/me/consents', system.addConsent),

  route('GET', '/api/v1/dictionaries', system.dictionaries),
  route('GET', '/api/v1/dictionaries/:type', system.dictionaries),
  route('PUT', '/api/v1/dictionaries/:type/items', system.replaceDictionaryItems),
  route('GET', '/api/v1/semesters', system.semesters),
  route('POST', '/api/v1/semesters', system.createSemester),
  route('PUT', '/api/v1/semesters/:id', system.updateSemester),

  route('GET', '/api/v1/announcements', system.announcements),
  route('GET', '/api/v1/announcements/:id', system.announcementDetail),
  route('POST', '/api/v1/announcements', system.createAnnouncement),
  route('PUT', '/api/v1/announcements/:id', system.updateAnnouncement),
  route('DELETE', '/api/v1/announcements/:id', system.offlineAnnouncement),

  route('GET', '/api/v1/admin/users', system.users),
  route('PUT', '/api/v1/admin/users/:id/status', system.setUserStatus),
  route('POST', '/api/v1/admin/users/:id/roles', system.assignRole),
  route('GET', '/api/v1/admin/roles', system.roles),
  route('POST', '/api/v1/admin/roles', system.createRole),
  route('PUT', '/api/v1/admin/roles/:id', system.updateRole),
  route('GET', '/api/v1/admin/privacy-policies', system.privacyPolicies),
  route('POST', '/api/v1/admin/privacy-policies', system.createPrivacyPolicy),

  route('GET', '/api/v1/audit/logs', system.auditLogs),
  route('GET', '/api/v1/audit/export-logs', system.exportLogs),
  route('GET', '/api/v1/stats/overview', stats.overview),
  route('POST', '/api/v1/stats/reports/export', system.reportExport),
  route('GET', '/api/v1/stats/reports/:jobId', system.reportStatus),
  route('GET', '/api/v1/stats/reports/:jobId/download-url', system.reportDownloadUrl),

  route('POST', '/api/v1/files/upload', file.upload),
  route('GET', '/api/v1/files/:id/metadata', file.metadata),
  route('GET', '/api/v1/files/:id/download-url', file.downloadUrl),
  route('DELETE', '/api/v1/files/:id', file.remove)
];

module.exports = { routes, route };
