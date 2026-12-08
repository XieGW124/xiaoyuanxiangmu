window.API = (function () {
  const BASE_URL = 'http://localhost:3000/api/v1';

  function getUserId() {
    return Number(localStorage.getItem('xUserId') || 1);
  }

  function setUserId(userId) {
    localStorage.setItem('xUserId', String(userId));
  }

  function idempotencyKey() {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function request(options) {
    const response = await fetch(BASE_URL + options.url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': String(getUserId()),
        ...(options.header || {})
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const body = await response.json();
    if (response.ok && body.code === 0) return body.data;
    throw new Error(body.message || '请求失败');
  }

  function pick(raw, snakeKey, camelKey) {
    if (raw[camelKey] !== undefined) return raw[camelKey];
    return raw[snakeKey];
  }

  function bool(value) {
    return value === 1 || value === true;
  }

  function parseJson(value, fallback) {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch (error) { return fallback; }
  }

  function mapClub(raw) {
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
    };
  }

  function mapRecruitment(raw) {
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
    };
  }

  function mapApplication(raw) {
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
    };
  }

  function mapReviewLog(raw) {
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
    };
  }

  function mapReviewApplication(raw) {
    const mapped = mapApplication(raw);
    mapped.logs = Array.isArray(raw.logs) ? raw.logs.map(mapReviewLog) : [];
    return mapped;
  }

  function mapNotification(raw) {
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
    };
  }

  function mapList(mapper) {
    return function (data) {
      return Array.isArray(data) ? data.map(mapper) : [];
    };
  }

  return {
    getUserId,
    setUserId,
    getClubs: (params = {}) => request({ url: '/clubs?' + new URLSearchParams(params) }).then(mapList(mapClub)),
    getClub: (id) => request({ url: `/clubs/${id}` }).then(mapClub),
    getRecruitments: (params = {}) => request({ url: '/recruitments?' + new URLSearchParams(params) }).then(mapList(mapRecruitment)),
    getRecruitment: (id) => request({ url: `/recruitments/${id}` }).then(mapRecruitment),
    getFormSchema: (id) => request({ url: `/recruitments/${id}/form-schema` }),
    precheckApplication: (recruitmentId) => request({ url: '/applications/precheck', method: 'POST', body: { recruitmentId } }),
    submitApplication: (data) => request({ url: '/applications', method: 'POST', body: data, header: { 'Idempotency-Key': idempotencyKey() } }).then(mapApplication),
    getMyApplications: (status) => request({ url: '/applications/mine' + (status ? '?status=' + encodeURIComponent(status) : '') }).then(mapList(mapApplication)),
    getApplication: (id) => request({ url: `/applications/${id}` }).then(mapApplication),
    withdrawApplication: (id, data = {}) => request({ url: `/applications/${id}/withdraw`, method: 'POST', body: data }).then(mapApplication),
    confirmApplication: (id, data = {}) => request({ url: `/applications/${id}/confirm`, method: 'POST', body: data }).then(mapApplication),
    getReviewApplications: (params = {}) => request({ url: '/review/applications?' + new URLSearchParams(params) }).then(mapList(mapApplication)),
    getReviewApplication: (id) => request({ url: `/review/applications/${id}` }).then(mapReviewApplication),
    reviewDecision: (id, data) => request({ url: `/review/applications/${id}/decision`, method: 'POST', body: data }).then(mapApplication),
    reviewWaitlist: (id, data) => request({ url: `/review/applications/${id}/waitlist`, method: 'POST', body: data }).then(mapApplication),
    getNotifications: (status) => request({ url: '/notifications' + (status ? '?status=' + encodeURIComponent(status) : '') }).then(mapList(mapNotification)),
    getUnreadCount: () => request({ url: '/notifications/unread-count' }),
    markNotificationRead: (id) => request({ url: `/notifications/${id}/read`, method: 'PUT' }).then(mapNotification),
    markAllNotificationsRead: () => request({ url: '/notifications/read-all', method: 'PUT' }),
    getProfile: () => request({ url: '/users/me' }),
    updateProfile: (data) => request({ url: '/users/me', method: 'PUT', body: data }),
    addConsent: (data) => request({ url: '/users/me/consents', method: 'POST', body: data }),
    getStatsOverview: () => request({ url: '/stats/overview' }),
    getSemesters: () => request({ url: '/semesters' }),
    createRecruitment: (data) => request({ url: '/recruitments', method: 'POST', body: data }).then(mapRecruitment),
    submitRecruitmentReview: (id) => request({ url: `/recruitments/${id}/submit-review`, method: 'POST' }).then(mapRecruitment),
    reviewRecruitment: (id, data) => request({ url: `/recruitments/${id}/review`, method: 'POST', body: data }).then(mapRecruitment),
    publishRecruitment: (id) => request({ url: `/recruitments/${id}/publish`, method: 'POST' }).then(mapRecruitment),
    pauseRecruitment: (id) => request({ url: `/recruitments/${id}/pause`, method: 'POST' }).then(mapRecruitment),
    endRecruitment: (id) => request({ url: `/recruitments/${id}/end`, method: 'POST' }).then(mapRecruitment)
  };
})();
