const clubRepository = require('../repositories/club.repository');
const auditRepository = require('../repositories/audit.repository');
const permission = require('./permission.service');
const { Errors } = require('../utils/errors');
const { requireFields } = require('../utils/validate');

const PUBLIC_STATUSES = ['ACTIVE'];

function audit(ctx, action, clubId, detail) {
  auditRepository.append({
    userId: ctx.userId,
    module: 'club',
    action,
    targetType: 'CLUB',
    targetId: clubId,
    detail,
    ip: ctx.ip
  });
}

function list(ctx, query) {
  const requestedStatus = query.status;
  const privileged = permission.isAdmin(ctx) || permission.hasRole(ctx, 'CLUB_ADMIN') || permission.hasRole(ctx, 'REVIEWER');

  if (requestedStatus && !privileged && requestedStatus !== 'ACTIVE') {
    throw Errors.forbidden('普通用户只能查看已启用社团');
  }

  const status = requestedStatus || (privileged ? undefined : 'ACTIVE');
  return clubRepository.list({
    keyword: query.keyword,
    categoryCode: query.categoryCode,
    collegeCode: query.collegeCode,
    status
  });
}

function detail(ctx, id) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  if (!PUBLIC_STATUSES.includes(club.status) && !permission.canManageClub(ctx, id) && !permission.isAdmin(ctx)) {
    throw Errors.forbidden('该社团暂不可见');
  }
  return club;
}

function create(ctx, payload) {
  permission.assertRole(ctx, ['CLUB_ADMIN', 'UNI_ADMIN']);
  requireFields(payload, ['name']);

  const club = clubRepository.create({
    name: payload.name,
    categoryCode: payload.categoryCode,
    collegeCode: payload.collegeCode,
    intro: payload.intro,
    logoUrl: payload.logoUrl,
    contactPhone: payload.contactPhone,
    status: 'DRAFT',
    createdBy: ctx.userId
  });

  if (permission.isAdmin(ctx)) {
    clubRepository.setStatus(club.id, 'ACTIVE');
    club.status = 'ACTIVE';
  }

  audit(ctx, 'CREATE', club.id, { name: club.name });
  return club;
}

function update(ctx, id, payload) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  permission.assertClubManager(ctx, id);

  if (club.status === 'DISABLED' && !permission.isAdmin(ctx)) {
    throw Errors.invalidStatus('已停用社团不可编辑');
  }

  const updated = clubRepository.update(id, payload);
  audit(ctx, 'UPDATE', id, payload);
  return updated;
}

function submitReview(ctx, id) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  permission.assertClubManager(ctx, id);
  if (!['DRAFT'].includes(club.status)) throw Errors.invalidStatus('仅草稿状态可提交审核');

  const updated = clubRepository.setStatus(id, 'PENDING_REVIEW');
  audit(ctx, 'SUBMIT_REVIEW', id, { from: club.status, to: updated.status });
  return updated;
}

function review(ctx, id, payload) {
  permission.assertAdmin(ctx);
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  if (club.status !== 'PENDING_REVIEW') throw Errors.invalidStatus('社团不在待审核状态');

  const decision = String(payload.decision || '').toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(decision)) throw Errors.badRequest('decision 必须为 APPROVE 或 REJECT');
  if (decision === 'REJECT' && !payload.comment) throw Errors.badRequest('退回时必须填写审核意见');

  const updated = clubRepository.setStatus(id, decision === 'APPROVE' ? 'ACTIVE' : 'DRAFT');
  audit(ctx, 'REVIEW', id, { decision, comment: payload.comment || null });
  return updated;
}

function setStatus(ctx, id, payload) {
  permission.assertAdmin(ctx);
  const status = String(payload.status || '').toUpperCase();
  if (!['ACTIVE', 'DISABLED'].includes(status)) throw Errors.badRequest('status 必须为 ACTIVE 或 DISABLED');

  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');

  const updated = clubRepository.setStatus(id, status);
  audit(ctx, 'SET_STATUS', id, { from: club.status, to: status });
  return updated;
}

function listMembers(ctx, id) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  if (!permission.canManageClub(ctx, id) && !permission.canReviewClub(ctx, id)) {
    throw Errors.outOfScope('无权查看社团成员');
  }
  return clubRepository.listMembers(id);
}

function addMember(ctx, id, payload) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  permission.assertClubManager(ctx, id);

  const roleInClub = String(payload.roleInClub || '').toUpperCase();
  if (!['ADMIN', 'REVIEWER', 'MEMBER'].includes(roleInClub)) {
    throw Errors.badRequest('roleInClub 不合法');
  }
  const userId = Number(payload.userId);
  if (!userId) throw Errors.badRequest('userId 必填');

  clubRepository.addMember(id, userId, roleInClub);
  audit(ctx, 'ADD_MEMBER', id, { userId, roleInClub });
  return clubRepository.listMembers(id);
}

function removeMember(ctx, id, userId, roleInClub) {
  const club = clubRepository.findById(id);
  if (!club) throw Errors.notFound('社团不存在');
  permission.assertClubManager(ctx, id);

  const role = String(roleInClub || 'ADMIN').toUpperCase();
  if (!['ADMIN', 'REVIEWER', 'MEMBER'].includes(role)) throw Errors.badRequest('roleInClub 不合法');

  clubRepository.removeMember(id, Number(userId), role);
  audit(ctx, 'REMOVE_MEMBER', id, { userId: Number(userId), roleInClub: role });
  return { removed: true };
}

module.exports = {
  list,
  detail,
  create,
  update,
  submitReview,
  review,
  setStatus,
  listMembers,
  addMember,
  removeMember
};
