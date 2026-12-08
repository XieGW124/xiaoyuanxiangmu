function pick(raw, snakeKey, camelKey) {
  if (raw[camelKey] !== undefined) return raw[camelKey]
  return raw[snakeKey]
}

function bool(value) {
  return value === 1 || value === true
}

function parseJson(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch (error) {
    return fallback
  }
}

export function mapClub(raw) {
  return {
    id: raw.id,
    name: raw.name,
    categoryCode: pick(raw, 'category_code', 'categoryCode'),
    collegeCode: pick(raw, 'college_code', 'collegeCode'),
    intro: raw.intro,
    logoUrl: pick(raw, 'logo_url', 'logoUrl'),
    contactPhone: pick(raw, 'contact_phone', 'contactPhone'),
    status: raw.status,
    createdBy: pick(raw, 'created_by', 'createdBy'),
    createdAt: pick(raw, 'created_at', 'createdAt'),
    updatedAt: pick(raw, 'updated_at', 'updatedAt')
  }
}

export function mapRecruitment(raw) {
  return {
    id: raw.id,
    clubId: pick(raw, 'club_id', 'clubId'),
    semesterId: pick(raw, 'semester_id', 'semesterId'),
    clubName: pick(raw, 'club_name', 'clubName'),
    semesterName: pick(raw, 'semester_name', 'semesterName'),
    name: raw.name,
    description: raw.description,
    startAt: pick(raw, 'start_at', 'startAt'),
    endAt: pick(raw, 'end_at', 'endAt'),
    quota: raw.quota,
    status: raw.status,
    formSchema: parseJson(pick(raw, 'form_schema', 'formSchema'), { fields: [] }),
    needReview: bool(pick(raw, 'need_review', 'needReview')),
    allowWithdraw: bool(pick(raw, 'allow_withdraw', 'allowWithdraw')),
    allowModify: bool(pick(raw, 'allow_modify', 'allowModify')),
    waitlistEnabled: bool(pick(raw, 'waitlist_enabled', 'waitlistEnabled')),
    reviewComment: pick(raw, 'review_comment', 'reviewComment'),
    reviewedBy: pick(raw, 'reviewed_by', 'reviewedBy'),
    version: raw.version,
    createdBy: pick(raw, 'created_by', 'createdBy'),
    createdAt: pick(raw, 'created_at', 'createdAt'),
    updatedAt: pick(raw, 'updated_at', 'updatedAt')
  }
}

export function mapApplication(raw) {
  return {
    id: raw.id,
    applicationNo: pick(raw, 'application_no', 'applicationNo'),
    studentId: pick(raw, 'student_id', 'studentId'),
    studentUserId: pick(raw, 'student_user_id', 'studentUserId'),
    recruitmentId: pick(raw, 'recruitment_id', 'recruitmentId'),
    status: raw.status,
    formData: parseJson(pick(raw, 'form_data', 'formData'), {}),
    attachmentIds: parseJson(pick(raw, 'attachment_ids', 'attachmentIds'), []),
    consentVersion: pick(raw, 'consent_version', 'consentVersion'),
    submittedAt: pick(raw, 'submitted_at', 'submittedAt'),
    reviewedAt: pick(raw, 'reviewed_at', 'reviewedAt'),
    reviewedBy: pick(raw, 'reviewed_by', 'reviewedBy'),
    rejectReason: pick(raw, 'reject_reason', 'rejectReason'),
    waitlistRank: pick(raw, 'waitlist_rank', 'waitlistRank'),
    confirmedAt: pick(raw, 'confirmed_at', 'confirmedAt'),
    version: raw.version,
    createdAt: pick(raw, 'created_at', 'createdAt'),
    updatedAt: pick(raw, 'updated_at', 'updatedAt'),
    studentNo: pick(raw, 'student_no', 'studentNo'),
    studentName: pick(raw, 'student_name', 'studentName'),
    collegeCode: pick(raw, 'college_code', 'collegeCode'),
    majorCode: pick(raw, 'major_code', 'majorCode'),
    grade: raw.grade,
    className: pick(raw, 'class_name', 'className'),
    recruitmentName: pick(raw, 'recruitment_name', 'recruitmentName'),
    clubId: pick(raw, 'club_id', 'clubId'),
    clubName: pick(raw, 'club_name', 'clubName'),
    quota: raw.quota,
    startAt: pick(raw, 'start_at', 'startAt'),
    endAt: pick(raw, 'end_at', 'endAt')
  }
}

export function mapReviewLog(raw) {
  return {
    id: raw.id,
    applicationId: pick(raw, 'application_id', 'applicationId'),
    reviewerId: pick(raw, 'reviewer_id', 'reviewerId'),
    reviewerName: pick(raw, 'reviewer_name', 'reviewerName'),
    action: raw.action,
    comment: raw.comment,
    fromStatus: pick(raw, 'from_status', 'fromStatus'),
    toStatus: pick(raw, 'to_status', 'toStatus'),
    createdAt: pick(raw, 'created_at', 'createdAt')
  }
}

export function mapReviewApplication(raw) {
  const application = mapApplication(raw)
  application.logs = Array.isArray(raw.logs) ? raw.logs.map(mapReviewLog) : []
  return application
}

export function mapNotification(raw) {
  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,
    channel: raw.channel,
    status: raw.status,
    readAt: pick(raw, 'read_at', 'readAt'),
    relatedType: pick(raw, 'related_type', 'relatedType'),
    relatedId: pick(raw, 'related_id', 'relatedId'),
    createdAt: pick(raw, 'created_at', 'createdAt'),
    updatedAt: pick(raw, 'updated_at', 'updatedAt')
  }
}

export function mapList(mapper) {
  return (data) => Array.isArray(data) ? data.map(mapper) : []
}
