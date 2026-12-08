const applicationRepository = require('../repositories/application.repository');
const recruitmentRepository = require('../repositories/recruitment.repository');
const notificationRepository = require('../repositories/notification.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');

const ACTIVE_APPROVED_STATUSES = ['APPROVED', 'CONFIRMED'];

function now() {
  return new Date().toISOString();
}

function notifyStudent(userId, title, content, applicationId) {
  if (!userId) return;
  notificationRepository.create({
    userId,
    title,
    content,
    relatedType: 'APPLICATION',
    relatedId: applicationId
  });
}

function audit(ctx, action, applicationId, detail) {
  auditRepository.append({
    userId: ctx ? ctx.userId : detail.actorId,
    module: 'review',
    action,
    targetType: 'APPLICATION',
    targetId: applicationId,
    detail,
    ip: ctx ? ctx.ip : null
  });
}

function assertReviewable(ctx, application) {
  const recruitment = recruitmentRepository.findById(application.recruitment_id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubReviewer(ctx, recruitment.club_id);
  return recruitment;
}

function list(ctx, query) {
  permission.assertRole(ctx, ['CLUB_ADMIN', 'REVIEWER', 'UNI_ADMIN', 'SYS_ADMIN']);
  return applicationRepository.listForReview({
    recruitmentId: query.recruitmentId ? Number(query.recruitmentId) : undefined,
    status: query.status,
    keyword: query.keyword,
    collegeCode: query.collegeCode,
    grade: query.grade,
    clubIds: permission.scopedClubIds(ctx)
  });
}

function detail(ctx, id) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  assertReviewable(ctx, application);
  return {
    ...application,
    formData: JSON.parse(application.form_data || '{}'),
    attachmentIds: JSON.parse(application.attachment_ids || '[]'),
    logs: applicationRepository.listReviewLogs(id)
  };
}

function decision(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  assertReviewable(ctx, application);

  if (!['PENDING_REVIEW', 'WAITLISTED'].includes(application.status)) {
    throw Errors.invalidStatus('仅待审核或候补中报名可审核');
  }

  const action = String(payload.decision || '').toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(action)) {
    throw Errors.badRequest('decision 必须为 APPROVE 或 REJECT');
  }
  if (action === 'REJECT' && !payload.comment) {
    throw Errors.badRequest('拒绝时必须填写原因');
  }

  const version = Number(payload.version);
  if (!Number.isInteger(version)) throw Errors.badRequest('version 必填且必须为整数');

  if (action === 'APPROVE') {
    const approved = recruitmentRepository.countApproved(application.recruitment_id);
    if (approved >= application.quota) throw Errors.quotaFull();
  }

  const status = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  const updated = applicationRepository.updateStatus(id, {
    status,
    reviewedAt: now(),
    reviewedBy: ctx.userId,
    rejectReason: action === 'REJECT' ? payload.comment : null,
    waitlistRank: status === 'APPROVED' ? null : application.waitlist_rank
  }, version);

  if (!updated) throw Errors.conflict();

  applicationRepository.addReviewLog({
    applicationId: id,
    reviewerId: ctx.userId,
    action,
    comment: payload.comment || null,
    fromStatus: application.status,
    toStatus: status
  });

  notifyStudent(
    application.student_user_id,
    action === 'APPROVE' ? '报名审核通过' : '报名未通过',
    action === 'APPROVE'
      ? `你对「${application.recruitment_name}」的报名已通过，请及时查看结果。`
      : `你对「${application.recruitment_name}」的报名未通过。原因：${payload.comment}`,
    id
  );

  audit(ctx, action, id, { from: application.status, to: status, comment: payload.comment || null });
  return updated;
}

function waitlist(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  const recruitment = assertReviewable(ctx, application);

  if (!recruitment.waitlist_enabled) throw Errors.invalidStatus('该活动未启用候补');
  if (application.status !== 'PENDING_REVIEW') throw Errors.invalidStatus('仅待审核报名可设为候补');

  const version = Number(payload.version);
  if (!Number.isInteger(version)) throw Errors.badRequest('version 必填且必须为整数');

  const rank = applicationRepository.nextWaitlistRank(application.recruitment_id);
  const updated = applicationRepository.updateStatus(id, {
    status: 'WAITLISTED',
    reviewedAt: now(),
    reviewedBy: ctx.userId,
    waitlistRank: rank
  }, version);
  if (!updated) throw Errors.conflict();

  applicationRepository.addReviewLog({
    applicationId: id,
    reviewerId: ctx.userId,
    action: 'WAITLIST',
    comment: payload.comment || null,
    fromStatus: application.status,
    toStatus: 'WAITLISTED'
  });

  notifyStudent(
    application.student_user_id,
    '报名进入候补',
    `你对「${application.recruitment_name}」的报名已进入候补，候补序号 ${rank}。`,
    id
  );

  audit(ctx, 'WAITLIST', id, { rank });
  return updated;
}

function promote(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  assertReviewable(ctx, application);

  if (application.status !== 'WAITLISTED') throw Errors.invalidStatus('仅候补报名可递补');

  const approved = recruitmentRepository.countApproved(application.recruitment_id);
  if (approved >= application.quota) throw Errors.quotaFull();

  const version = Number(payload.version === undefined ? application.version : payload.version);
  const updated = applicationRepository.updateStatus(id, {
    status: 'APPROVED',
    reviewedAt: now(),
    reviewedBy: ctx.userId,
    waitlistRank: null
  }, version);
  if (!updated) throw Errors.conflict();

  applicationRepository.addReviewLog({
    applicationId: id,
    reviewerId: ctx.userId,
    action: 'PROMOTE',
    comment: payload.comment || null,
    fromStatus: 'WAITLISTED',
    toStatus: 'APPROVED'
  });

  notifyStudent(
    application.student_user_id,
    '候补递补成功',
    `你对「${application.recruitment_name}」的报名已递补为通过。`,
    id
  );

  audit(ctx, 'PROMOTE', id, {});
  return updated;
}

function promoteNextInternal(recruitmentId, actorId, reason) {
  const recruitment = recruitmentRepository.findById(recruitmentId);
  if (!recruitment || !recruitment.waitlist_enabled) return null;

  const approved = recruitmentRepository.countApproved(recruitmentId);
  if (approved >= recruitment.quota) return null;

  const next = applicationRepository.findNextWaitlisted(recruitmentId);
  if (!next) return null;

  const updated = applicationRepository.updateStatus(next.id, {
    status: 'APPROVED',
    reviewedAt: now(),
    reviewedBy: actorId,
    waitlistRank: null
  }, next.version);
  if (!updated) return null;

  const full = applicationRepository.findById(next.id);
  applicationRepository.addReviewLog({
    applicationId: next.id,
    reviewerId: actorId,
    action: 'PROMOTE',
    comment: reason || '自动递补',
    fromStatus: 'WAITLISTED',
    toStatus: 'APPROVED'
  });
  notifyStudent(
    full.student_user_id,
    '候补递补成功',
    `你对「${full.recruitment_name}」的报名已自动递补为通过。`,
    next.id
  );
  audit(null, 'PROMOTE', next.id, { auto: true, reason: reason || null, actorId });
  return updated;
}

function logs(ctx, id) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  assertReviewable(ctx, application);

  return applicationRepository.listReviewLogs(id).map((row) => ({
    id: row.id,
    applicationId: row.application_id,
    reviewerId: row.reviewer_id,
    reviewerName: row.reviewer_name,
    action: row.action,
    comment: row.comment,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    createdAt: row.created_at
  }));
}

function exportList(ctx, query) {
  permission.assertRole(ctx, ['CLUB_ADMIN', 'REVIEWER', 'UNI_ADMIN', 'SYS_ADMIN']);
  return applicationRepository.listForReview({
    recruitmentId: query.recruitmentId ? Number(query.recruitmentId) : undefined,
    status: query.status,
    keyword: query.keyword,
    collegeCode: query.collegeCode,
    grade: query.grade,
    clubIds: permission.scopedClubIds(ctx)
  });
}

module.exports = {
  list,
  detail,
  decision,
  waitlist,
  promote,
  promoteNextInternal,
  logs,
  exportList
};
