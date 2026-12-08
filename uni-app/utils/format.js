const STATUS_TEXT = {
  DRAFT: '草稿',
  PENDING_REVIEW: '待审核',
  WAITLISTED: '候补中',
  APPROVED: '已通过',
  REJECTED: '已拒绝',
  WITHDRAWN: '已撤销',
  CONFIRMED: '已确认',
  EXPIRED: '已失效',
  ACTIVE: '已启用',
  DISABLED: '已停用',
  PUBLISHED: '已发布',
  REGISTRATION_OPEN: '报名中',
  PAUSED: '已暂停',
  REGISTRATION_CLOSED: '报名结束',
  REVIEWING: '审核中',
  ARCHIVED: '已归档',
  SENT: '未读',
  READ: '已读'
}

export function statusText(status) {
  return STATUS_TEXT[status] || status || '-'
}

export function formatTime(value) {
  if (!value) return '-'
  return String(value).replace('T', ' ').slice(0, 16)
}
