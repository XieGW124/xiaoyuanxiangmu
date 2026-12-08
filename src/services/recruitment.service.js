const recruitmentRepository = require('../repositories/recruitment.repository');
const clubRepository = require('../repositories/club.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');
const { requireFields, parseJson, validateFormSchema } = require('../utils/validate');

const PUBLIC_STATUSES = ['PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'REVIEWING', 'ARCHIVED'];

function audit(ctx, action, recruitmentId, detail) {
  auditRepository.append({
    userId: ctx.userId,
    module: 'recruitment',
    action,
    targetType: 'RECRUITMENT',
    targetId: recruitmentId,
    detail,
    ip: ctx.ip
  });
}

function assertTimeRange(startAt, endAt) {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw Errors.badRequest('endAt 必须晚于 startAt');
  }
}

function list(ctx, query) {
  const privileged = permission.isAdmin(ctx) || permission.hasRole(ctx, 'CLUB_ADMIN') || permission.hasRole(ctx, 'REVIEWER');
  const normalizedStatus = query.status;

  if (!privileged) {
    if (normalizedStatus && !PUBLIC_STATUSES.includes(normalizedStatus)) return [];
    return recruitmentRepository.list({ ...query, clubIds: undefined, status: normalizedStatus }).filter((item) =>
      PUBLIC_STATUSES.includes(item.status)
    );
  }

  const clubIds = permission.hasRole(ctx, 'CLUB_ADMIN') || permission.hasRole(ctx, 'REVIEWER')
    ? permission.scopedClubIds(ctx)
    : undefined;
  return recruitmentRepository.list({ ...query, clubIds, status: normalizedStatus });
}

function mine(ctx) {
  permission.assertRole(ctx, ['CLUB_ADMIN', 'REVIEWER', 'UNI_ADMIN']);
  return recruitmentRepository.list({ clubIds: permission.scopedClubIds(ctx) });
}

function detail(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');

  const privileged = permission.isAdmin(ctx) || permission.canManageClub(ctx, recruitment.club_id) ||
    permission.canReviewClub(ctx, recruitment.club_id);
  if (!privileged && !PUBLIC_STATUSES.includes(recruitment.status)) {
    throw Errors.forbidden('该招新活动暂不可见');
  }
  return recruitment;
}

function create(ctx, payload) {
  permission.assertRole(ctx, ['CLUB_ADMIN', 'UNI_ADMIN']);
  requireFields(payload, ['clubId', 'semesterId', 'name', 'startAt', 'endAt', 'quota']);
  permission.assertClubManager(ctx, payload.clubId);
  assertTimeRange(payload.startAt, payload.endAt);

  const quota = Number(payload.quota);
  if (!Number.isInteger(quota) || quota <= 0) throw Errors.badRequest('quota 必须为正整数');

  const formSchema = payload.formSchema || { fields: [] };
  validateFormSchema(formSchema);

  const recruitment = recruitmentRepository.create({
    clubId: Number(payload.clubId),
    semesterId: Number(payload.semesterId),
    name: payload.name,
    description: payload.description,
    startAt: payload.startAt,
    endAt: payload.endAt,
    quota,
    formSchema: JSON.stringify(formSchema),
    needReview: payload.needReview === undefined ? 1 : Number(Boolean(payload.needReview)),
    allowWithdraw: payload.allowWithdraw === undefined ? 1 : Number(Boolean(payload.allowWithdraw)),
    allowModify: payload.allowModify === undefined ? 0 : Number(Boolean(payload.allowModify)),
    waitlistEnabled: payload.waitlistEnabled === undefined ? 0 : Number(Boolean(payload.waitlistEnabled)),
    status: 'DRAFT',
    createdBy: ctx.userId
  });

  audit(ctx, 'CREATE', recruitment.id, { name: recruitment.name, clubId: recruitment.club_id });
  return recruitment;
}

function update(ctx, id, payload) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);

  if (!['DRAFT', 'PENDING_REVIEW', 'PUBLISHED'].includes(recruitment.status)) {
    throw Errors.invalidStatus('当前状态不允许修改活动');
  }
  if (payload.startAt || payload.endAt) {
    assertTimeRange(payload.startAt || recruitment.start_at, payload.endAt || recruitment.end_at);
  }
  if (payload.quota !== undefined) {
    const quota = Number(payload.quota);
    if (!Number.isInteger(quota) || quota <= 0) throw Errors.badRequest('quota 必须为正整数');
    if (quota < recruitmentRepository.countApproved(id)) {
      throw Errors.badRequest('名额不能小于已通过人数');
    }
    payload.quota = quota;
  }

  const updated = recruitmentRepository.update(id, payload, payload.version);
  if (!updated) throw Errors.conflict('活动已被其他操作更新，请刷新后重试');

  audit(ctx, 'UPDATE', id, payload);
  return updated;
}

function submitReview(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (recruitment.status !== 'DRAFT') throw Errors.invalidStatus('仅草稿状态可提交审核');

  const schema = parseJson(recruitment.form_schema, { fields: [] });
  if (!Array.isArray(schema.fields) || schema.fields.length === 0) {
    throw Errors.badRequest('提交审核前至少需要配置一个报名表单字段');
  }

  const updated = recruitmentRepository.setStatus(id, 'PENDING_REVIEW');
  audit(ctx, 'SUBMIT_REVIEW', id, { from: recruitment.status, to: updated.status });
  return updated;
}

function review(ctx, id, payload) {
  permission.assertAdmin(ctx);
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  if (recruitment.status !== 'PENDING_REVIEW') throw Errors.invalidStatus('活动不在待审核状态');

  const decision = String(payload.decision || '').toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(decision)) throw Errors.badRequest('decision 必须为 APPROVE 或 REJECT');
  if (decision === 'REJECT' && !payload.comment) throw Errors.badRequest('退回时必须填写审核意见');

  const updated = recruitmentRepository.setStatus(id, decision === 'APPROVE' ? 'PUBLISHED' : 'REJECTED', {
    reviewComment: payload.comment || null,
    reviewedBy: ctx.userId
  });
  audit(ctx, 'REVIEW', id, { decision, comment: payload.comment || null });
  return updated;
}

function publish(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (!['PUBLISHED', 'REGISTRATION_CLOSED'].includes(recruitment.status)) {
    throw Errors.invalidStatus('仅已发布或已结束活动可开启报名');
  }

  const updated = recruitmentRepository.setStatus(id, 'REGISTRATION_OPEN');
  audit(ctx, 'PUBLISH', id, { from: recruitment.status, to: updated.status });
  return updated;
}

function pause(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (recruitment.status !== 'REGISTRATION_OPEN') throw Errors.invalidStatus('仅报名中活动可暂停');

  const updated = recruitmentRepository.setStatus(id, 'PAUSED');
  audit(ctx, 'PAUSE', id, {});
  return updated;
}

function resume(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (recruitment.status !== 'PAUSED') throw Errors.invalidStatus('仅已暂停活动可恢复');

  const updated = recruitmentRepository.setStatus(id, 'REGISTRATION_OPEN');
  audit(ctx, 'RESUME', id, {});
  return updated;
}

function end(ctx, id) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (!['REGISTRATION_OPEN', 'PAUSED', 'PUBLISHED'].includes(recruitment.status)) {
    throw Errors.invalidStatus('当前状态不允许结束活动');
  }

  const updated = recruitmentRepository.setStatus(id, 'REGISTRATION_CLOSED');
  audit(ctx, 'END', id, { from: recruitment.status, to: updated.status });
  return updated;
}

function getFormSchema(ctx, id) {
  const recruitment = detail(ctx, id);
  return parseJson(recruitment.form_schema, { fields: [] });
}

function updateFormSchema(ctx, id, payload) {
  const recruitment = recruitmentRepository.findById(id);
  if (!recruitment) throw Errors.notFound('招新活动不存在');
  permission.assertClubManager(ctx, recruitment.club_id);
  if (!['DRAFT', 'PENDING_REVIEW'].includes(recruitment.status)) {
    throw Errors.invalidStatus('仅草稿或待审核状态可修改报名表单');
  }

  validateFormSchema(payload);
  const updated = recruitmentRepository.updateFormSchema(id, JSON.stringify(payload));
  audit(ctx, 'UPDATE_FORM_SCHEMA', id, { fieldCount: payload.fields.length });
  return parseJson(updated.form_schema, { fields: [] });
}

module.exports = {
  list,
  mine,
  detail,
  create,
  update,
  submitReview,
  review,
  publish,
  pause,
  resume,
  end,
  getFormSchema,
  updateFormSchema
};
