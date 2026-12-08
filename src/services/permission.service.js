const clubRepository = require('../repositories/club.repository');
const { Errors } = require('../utils/errors');

function hasRole(ctx, code) {
  return Boolean(ctx && Array.isArray(ctx.roles) && ctx.roles.includes(code));
}

function isAdmin(ctx) {
  return hasRole(ctx, 'UNI_ADMIN') || hasRole(ctx, 'SYS_ADMIN');
}

function assertRole(ctx, codes) {
  const list = Array.isArray(codes) ? codes : [codes];
  if (list.some((code) => hasRole(ctx, code))) return;
  throw Errors.forbidden('当前角色无权执行该操作');
}

function assertAdmin(ctx) {
  if (!isAdmin(ctx)) throw Errors.forbidden('需要校级管理员或系统管理员权限');
}

function parseClubScope(scope) {
  const match = /^CLUB:(\d+)$/.exec(String(scope || ''));
  return match ? Number(match[1]) : null;
}

function scopedClubIds(ctx) {
  if (isAdmin(ctx)) return null;

  const ids = new Set();
  for (const scope of ctx.dataScopes || []) {
    if (scope === 'ALL') return null;
    const clubId = parseClubScope(scope);
    if (clubId) ids.add(clubId);
  }
  for (const clubId of clubRepository.listManagedClubIds(ctx.userId)) ids.add(clubId);

  return [...ids].sort((a, b) => a - b);
}

function canManageClub(ctx, clubId) {
  if (isAdmin(ctx)) return true;
  if (!hasRole(ctx, 'CLUB_ADMIN')) return false;

  const target = Number(clubId);
  if ((ctx.dataScopes || []).includes('ALL')) return true;
  if ((ctx.dataScopes || []).some((scope) => parseClubScope(scope) === target)) return true;
  return clubRepository.hasActiveMember(target, ctx.userId, 'ADMIN');
}

function canReviewClub(ctx, clubId) {
  if (isAdmin(ctx)) return true;
  if (!hasRole(ctx, 'CLUB_ADMIN') && !hasRole(ctx, 'REVIEWER')) return false;

  const target = Number(clubId);
  if ((ctx.dataScopes || []).includes('ALL')) return true;
  if ((ctx.dataScopes || []).some((scope) => parseClubScope(scope) === target)) return true;
  return (
    clubRepository.hasActiveMember(target, ctx.userId, 'ADMIN') ||
    clubRepository.hasActiveMember(target, ctx.userId, 'REVIEWER')
  );
}

function assertClubManager(ctx, clubId) {
  if (!canManageClub(ctx, clubId)) throw Errors.outOfScope('只能管理本人负责的社团');
}

function assertClubReviewer(ctx, clubId) {
  if (!canReviewClub(ctx, clubId)) throw Errors.outOfScope('只能处理本人负责社团的报名');
}

module.exports = {
  hasRole,
  isAdmin,
  assertRole,
  assertAdmin,
  scopedClubIds,
  canManageClub,
  canReviewClub,
  assertClubManager,
  assertClubReviewer
};
