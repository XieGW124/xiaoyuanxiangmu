const applicationRepository = require('../repositories/application.repository');
const recruitmentRepository = require('../repositories/recruitment.repository');
const notificationRepository = require('../repositories/notification.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const reviewService = require('./review.service');
const { Errors } = require('../utils/errors');
const { withIdempotency } = require('../utils/idempotency');
const { parseJson, validateFormData } = require('../utils/validate');

const OPEN_STATUSES = ['PUBLISHED', 'REGISTRATION_OPEN'];

function now() {
  return new Date().toISOString();
}

function assertStudent(ctx) {
  if (!ctx.student) throw Errors.forbidden('仅学生账号可以报名');
  if (!ctx.user.identity_verified) throw Errors.unverified();
  if (ctx.student.enrollment_status !== 'NORMAL') throw Errors.badEnrollment();
}

function assertOpenWindow(recruitment) {
  if (!OPEN_STATUSES.includes(recruitment.status)) {
    throw Errors.notInWindow('活动当前未开放报名');
  }

  const current = Date.now();
  const start = new Date(recruitment.start_at).getTime();
  const end = new Date(recruitment.end_at).getTime();
  if (current < start || current > end) throw Errors.notInWindow();
}

function makeApplicationNo() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const tail = String(Date.now()).slice(-8);
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `APP${date}${tail}${random}`;
}

function audit(ctx, action, applicationId, detail) {
  auditRepository.append({
    userId: ctx.userId,
    module: 'application',
    action,
    targetType: 'APPLICATION',
    targetId: applicationId,
    detail,
    ip: ctx.ip
  });
}

function notify(userId, title, content, applicationId) {
  if (!userId) return;
  notificationRepository.create({
    userId,
    title,
    content,
    relatedType: 'APPLICATION',
    relatedId: applicationId
  });
}

function listMine(ctx, status) {
  assertStudent(ctx);
  return applicationRepository.listMine(ctx.student.id, status);
}

function detail(ctx, id) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');

  const isOwner = application.student_user_id === ctx.userId;
  const canReview = permission.canReviewClub(ctx, application.club_id);
  if (!isOwner && !canReview) throw Errors.outOfScope('无权查看该报名记录');

  return {
    ...application,
    formData: parseJson(application.form_data, {}),
    attachmentIds: parseJson(application.attachment_ids, [])
  };
}

function precheck(ctx, recruitmentId) {
  assertStudent(ctx);
  const recruitment = recruitmentRepository.findById(recruitmentId);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  assertOpenWindow(recruitment);

  const existing = applicationRepository.findActiveByStudentAndRecruitment(ctx.student.id, recruitment.id);
  if (existing) throw Errors.duplicate();

  const approved = recruitmentRepository.countApproved(recruitment.id);
  const remaining = Math.max(recruitment.quota - approved, 0);
  const canWaitlist = remaining === 0 && Boolean(recruitment.waitlist_enabled);

  return {
    eligible: remaining > 0 || canWaitlist,
    remaining,
    canWaitlist,
    recruitmentId: recruitment.id,
    recruitmentName: recruitment.name
  };
}

function validateSubmission(ctx, payload) {
  assertStudent(ctx);
  if (!payload.recruitmentId) throw Errors.badRequest('recruitmentId 必填');
  if (!payload.consentVersion) throw Errors.badRequest('请先同意隐私政策');

  const recruitment = recruitmentRepository.findById(payload.recruitmentId);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  assertOpenWindow(recruitment);

  const existing = applicationRepository.findActiveByStudentAndRecruitment(ctx.student.id, recruitment.id);
  if (existing) throw Errors.duplicate();

  const cleanedFormData = validateFormData(recruitment.form_schema, payload.formData);
  const approved = recruitmentRepository.countApproved(recruitment.id);
  let targetStatus = 'PENDING_REVIEW';
  let waitlistRank = null;

  if (approved >= recruitment.quota) {
    if (!recruitment.waitlist_enabled) throw Errors.quotaFull();
    targetStatus = 'WAITLISTED';
    waitlistRank = applicationRepository.nextWaitlistRank(recruitment.id);
  } else if (!recruitment.need_review) {
    targetStatus = 'APPROVED';
  }

  return { recruitment, cleanedFormData, targetStatus, waitlistRank };
}

function submitInternal(ctx, payload) {
  const { recruitment, cleanedFormData, targetStatus, waitlistRank } = validateSubmission(ctx, payload);
  const submittedAt = now();

  const application = applicationRepository.create({
    applicationNo: makeApplicationNo(),
    studentId: ctx.student.id,
    recruitmentId: recruitment.id,
    status: targetStatus,
    formData: JSON.stringify(cleanedFormData),
    attachmentIds: JSON.stringify(Array.isArray(payload.attachmentIds) ? payload.attachmentIds : []),
    consentVersion: payload.consentVersion,
    submittedAt,
    waitlistRank
  });

  if (targetStatus === 'APPROVED' || targetStatus === 'WAITLISTED') {
    applicationRepository.addReviewLog({
      applicationId: application.id,
      reviewerId: ctx.userId,
      action: targetStatus === 'APPROVED' ? 'APPROVE' : 'WAITLIST',
      comment: targetStatus === 'WAITLISTED' ? '名额已满，自动进入候补' : '无需审核，自动通过',
      fromStatus: 'PENDING_REVIEW',
      toStatus: targetStatus
    });
  }

  notify(
    ctx.userId,
    '报名提交成功',
    `你已提交「${recruitment.name}」的报名，当前状态：${targetStatus}。`,
    application.id
  );
  audit(ctx, 'SUBMIT', application.id, {
    recruitmentId: recruitment.id,
    status: targetStatus,
    waitlistRank
  });

  return application;
}

function submit(ctx, payload, idempotencyKey) {
  return withIdempotency(idempotencyKey, () => submitInternal(ctx, payload));
}

function modify(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  if (application.student_user_id !== ctx.userId) throw Errors.outOfScope('只能修改本人报名');

  const recruitment = recruitmentRepository.findById(application.recruitment_id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  if (!recruitment.allow_modify) throw Errors.invalidStatus('该活动不允许修改报名信息');
  if (!['PENDING_REVIEW', 'WAITLISTED'].includes(application.status)) {
    throw Errors.invalidStatus('当前状态不允许修改报名信息');
  }

  const cleaned = validateFormData(recruitment.form_schema, payload.formData);
  const version = Number(payload.version === undefined ? application.version : payload.version);
  const updated = applicationRepository.updateFormData(id, JSON.stringify(cleaned), version);
  if (!updated) throw Errors.conflict();

  audit(ctx, 'MODIFY', id, { fields: Object.keys(cleaned) });
  return { ...updated, formData: cleaned };
}

function withdraw(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  if (application.student_user_id !== ctx.userId) throw Errors.outOfScope('只能撤销本人报名');

  const recruitment = recruitmentRepository.findById(application.recruitment_id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  if (!recruitment.allow_withdraw) throw Errors.invalidStatus('该活动不允许撤销报名');
  if (!['PENDING_REVIEW', 'WAITLISTED', 'APPROVED', 'CONFIRMED'].includes(application.status)) {
    throw Errors.invalidStatus('当前状态不允许撤销');
  }

  const version = Number(payload.version === undefined ? application.version : payload.version);
  const previousStatus = application.status;
  const updated = applicationRepository.updateStatus(id, {
    status: 'WITHDRAWN',
    reviewedBy: ctx.userId,
    reviewedAt: now(),
    waitlistRank: null
  }, version);
  if (!updated) throw Errors.conflict();

  applicationRepository.addReviewLog({
    applicationId: id,
    reviewerId: ctx.userId,
    action: 'WITHDRAW',
    comment: payload.comment || null,
    fromStatus: previousStatus,
    toStatus: 'WITHDRAWN'
  });

  notify(ctx.userId, '报名已撤销', `你已撤销「${recruitment.name}」的报名。`, id);
  audit(ctx, 'WITHDRAW', id, { from: previousStatus, to: 'WITHDRAWN' });

  if (['APPROVED', 'CONFIRMED'].includes(previousStatus)) {
    reviewService.promoteNextInternal(recruitment.id, ctx.userId, '已录取学生撤销报名，自动递补');
  }

  return updated;
}

function confirm(ctx, id, payload) {
  const application = applicationRepository.findById(id);
  if (!application) throw Errors.notFound('报名记录不存在');
  if (application.student_user_id !== ctx.userId) throw Errors.outOfScope('只能确认本人报名');
  if (application.status !== 'APPROVED') throw Errors.invalidStatus('仅已通过报名可确认');

  const version = Number(payload.version === undefined ? application.version : payload.version);
  const updated = applicationRepository.updateStatus(id, {
    status: 'CONFIRMED',
    confirmedAt: now(),
    reviewedBy: ctx.userId
  }, version);
  if (!updated) throw Errors.conflict();

  applicationRepository.addReviewLog({
    applicationId: id,
    reviewerId: ctx.userId,
    action: 'CONFIRM',
    comment: payload.comment || null,
    fromStatus: 'APPROVED',
    toStatus: 'CONFIRMED'
  });

  notify(ctx.userId, '录取已确认', `你已确认加入「${application.recruitment_name}」。`, id);
  audit(ctx, 'CONFIRM', id, {});
  return updated;
}

module.exports = {
  listMine,
  detail,
  precheck,
  submit,
  modify,
  withdraw,
  confirm
};
