import request from './request.js'
import {
  mapClub,
  mapRecruitment,
  mapApplication,
  mapReviewApplication,
  mapNotification,
  mapList
} from './mapper.js'

function idempotencyKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function getClubs(params = {}) {
  return request({ url: '/clubs', data: params }).then(mapList(mapClub))
}

export function getClub(id) {
  return request({ url: `/clubs/${id}` }).then(mapClub)
}

export function getRecruitments(params = {}) {
  return request({ url: '/recruitments', data: params }).then(mapList(mapRecruitment))
}

export function getRecruitment(id) {
  return request({ url: `/recruitments/${id}` }).then(mapRecruitment)
}

export function getFormSchema(id) {
  return request({ url: `/recruitments/${id}/form-schema` })
}

export function precheckApplication(recruitmentId) {
  return request({ url: '/applications/precheck', method: 'POST', data: { recruitmentId } })
}

export function submitApplication(data) {
  return request({
    url: '/applications',
    method: 'POST',
    data,
    header: { 'Idempotency-Key': idempotencyKey() }
  }).then(mapApplication)
}

export function getMyApplications(status) {
  return request({ url: '/applications/mine', data: status ? { status } : {} })
    .then(mapList(mapApplication))
}

export function getApplication(id) {
  return request({ url: `/applications/${id}` }).then(mapApplication)
}

export function withdrawApplication(id, data = {}) {
  return request({ url: `/applications/${id}/withdraw`, method: 'POST', data }).then(mapApplication)
}

export function confirmApplication(id, data = {}) {
  return request({ url: `/applications/${id}/confirm`, method: 'POST', data }).then(mapApplication)
}

export function getReviewApplications(params = {}) {
  return request({ url: '/review/applications', data: params }).then(mapList(mapApplication))
}

export function getReviewApplication(id) {
  return request({ url: `/review/applications/${id}` }).then(mapReviewApplication)
}

export function reviewDecision(id, data) {
  return request({ url: `/review/applications/${id}/decision`, method: 'POST', data }).then(mapApplication)
}

export function reviewWaitlist(id, data) {
  return request({ url: `/review/applications/${id}/waitlist`, method: 'POST', data }).then(mapApplication)
}

export function getNotifications(status) {
  return request({ url: '/notifications', data: status ? { status } : {} })
    .then(mapList(mapNotification))
}

export function getUnreadCount() {
  return request({ url: '/notifications/unread-count' })
}

export function markNotificationRead(id) {
  return request({ url: `/notifications/${id}/read`, method: 'PUT' }).then(mapNotification)
}

export function markAllNotificationsRead() {
  return request({ url: '/notifications/read-all', method: 'PUT' })
}

export function getProfile() {
  return request({ url: '/users/me' })
}

export function updateProfile(data) {
  return request({ url: '/users/me', method: 'PUT', data })
}

export function getConsents() {
  return request({ url: '/users/me/consents' })
}

export function addConsent(data) {
  return request({ url: '/users/me/consents', method: 'POST', data })
}

export function getStatsOverview() {
  return request({ url: '/stats/overview' })
}

export function publishRecruitment(id) {
  return request({ url: `/recruitments/${id}/publish`, method: 'POST' }).then(mapRecruitment)
}

export function pauseRecruitment(id) {
  return request({ url: `/recruitments/${id}/pause`, method: 'POST' }).then(mapRecruitment)
}

export function endRecruitment(id) {
  return request({ url: `/recruitments/${id}/end`, method: 'POST' }).then(mapRecruitment)
}
