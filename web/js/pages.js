window.Pages = (function () {
  const e = (value) => UI.escapeHtml(value);

  function kv(label, value) {
    return `<div class="kv"><span class="k">${e(label)}</span><span class="v">${e(value === undefined || value === null ? '-' : value)}</span></div>`;
  }

  function chips(items, current) {
    return `<div class="filters">${items.map((item) => `
      <button class="filter-chip ${current === item.value ? 'active' : ''}" data-filter="${e(item.value)}">${e(item.label)}</button>
    `).join('')}</div>`;
  }

  function bindChips(root, path, key) {
    root.querySelectorAll('[data-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        const value = button.dataset.filter;
        UI.go(value ? `${path}?${key}=${encodeURIComponent(value)}` : path);
      });
    });
  }

  function cardShell(title, body, extraClass = '') {
    return `<section class="card ${extraClass}"><div class="card-title">${e(title)}</div>${body}</section>`;
  }

  function login() {
    const current = API.getUserId();
    const roles = [
      { userId: 1, roleCode: 'STU', name: '学生', desc: '浏览社团、提交报名、查看结果' },
      { userId: 2, roleCode: 'CLUB_ADMIN', name: '社团管理员', desc: '发布招新、审核报名、导出名单' },
      { userId: 3, roleCode: 'UNI_ADMIN', name: '校级管理员', desc: '审核活动、查看统计、管理配置' }
    ];

    return {
      html: `
        <div class="hero">
          <h1>校园社团报名</h1>
          <p>选择一个身份进入系统</p>
        </div>
        <div class="grid">
          ${roles.map((role) => `
            <section class="card clickable role-card ${current === role.userId ? 'role-active' : ''}" data-user-id="${role.userId}">
              <div class="row-between">
                <div>
                  <div class="card-title">${e(role.name)}</div>
                  <div class="muted">${e(role.desc)}</div>
                </div>
                <span class="tag">${e(role.roleCode)}</span>
              </div>
            </section>
          `).join('')}
        </div>
        <div class="actions"><button class="btn btn-primary" id="enter">进入系统</button></div>
      `,
      mounted(root) {
        root.querySelectorAll('.role-card').forEach((card) => {
          card.addEventListener('click', () => {
            API.setUserId(card.dataset.userId);
            root.querySelectorAll('.role-card').forEach((item) => item.classList.remove('role-active'));
            card.classList.add('role-active');
          });
        });
        root.querySelector('#enter').addEventListener('click', () => UI.go('/home'));
      }
    };
  }

  async function home(query) {
    const keyword = query.get('keyword') || '';
    const params = keyword ? { keyword } : {};
    const [clubs, recruitments] = await Promise.all([
      API.getClubs({ ...params, status: 'ACTIVE' }),
      API.getRecruitments({ ...params, status: 'REGISTRATION_OPEN' })
    ]);

    return {
      html: `
        <div class="hero">
          <h1>发现适合你的社团</h1>
          <p>查看招新信息，在线完成报名</p>
        </div>
        <form id="searchForm" class="form-item">
          <input class="form-input" name="keyword" value="${e(keyword)}" placeholder="搜索社团或招新活动" />
        </form>
        <div class="section-title">进行中的招新</div>
        ${recruitments.length === 0 ? '<div class="empty">暂无进行中的招新活动</div>' : ''}
        <div class="grid">
          ${recruitments.map((item) => `
            <section class="card clickable" data-recruitment-id="${item.id}">
              <div class="row-between"><div class="card-title">${e(item.name)}</div>${UI.statusTag(item.status)}</div>
              <div class="muted">${e(item.clubName)}</div>
              <div class="muted">报名截止：${e(UI.formatTime(item.endAt))}</div>
              <div class="wrap" style="margin-top:8px">
                <span class="tag">名额 ${e(item.quota)}</span>
                <span class="tag">${e(item.semesterName)}</span>
              </div>
            </section>
          `).join('')}
        </div>
        <div class="section-title">推荐社团</div>
        ${clubs.length === 0 ? '<div class="empty">暂无社团数据</div>' : ''}
        <div class="grid">
          ${clubs.map((club) => `
            <section class="card clickable" data-club-id="${club.id}">
              <div class="card-title">${e(club.name)}</div>
              <div class="muted">${e(club.categoryCode)} · ${e(club.collegeCode)}</div>
              <div class="muted">${e(club.intro)}</div>
            </section>
          `).join('')}
        </div>
      `,
      mounted(root) {
        root.querySelector('#searchForm').addEventListener('submit', (event) => {
          event.preventDefault();
          const value = new FormData(event.target).get('keyword').trim();
          UI.go(value ? `/home?keyword=${encodeURIComponent(value)}` : '/home');
        });
        root.querySelectorAll('[data-recruitment-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/recruitments/${item.dataset.recruitmentId}`));
        });
        root.querySelectorAll('[data-club-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/clubs/${item.dataset.clubId}`));
        });
      }
    };
  }

  async function clubDetail(id) {
    const [club, recruitments] = await Promise.all([
      API.getClub(id),
      API.getRecruitments({ clubId: id })
    ]);

    return {
      html: `
        ${cardShell(club.name, `
          <div class="wrap">
            <span class="tag">${e(club.categoryCode)}</span>
            <span class="tag">${e(club.collegeCode)}</span>
            ${UI.statusTag(club.status)}
          </div>
          <div class="section-title">社团简介</div>
          <div>${e(club.intro || '-')}</div>
          <div class="section-title">联系方式</div>
          ${kv('contactPhone', club.contactPhone)}
        `)}
        <div class="section-title">该社团的招新活动</div>
        ${recruitments.length === 0 ? '<div class="empty">暂无招新活动</div>' : ''}
        <div class="grid">
          ${recruitments.map((item) => `
            <section class="card clickable" data-recruitment-id="${item.id}">
              <div class="row-between"><div class="card-title">${e(item.name)}</div>${UI.statusTag(item.status)}</div>
              <div class="muted">报名时间：${e(UI.formatTime(item.startAt))} 至 ${e(UI.formatTime(item.endAt))}</div>
              ${kv('quota', item.quota)}
            </section>
          `).join('')}
        </div>
      `,
      mounted(root) {
        root.querySelectorAll('[data-recruitment-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/recruitments/${item.dataset.recruitmentId}`));
        });
      }
    };
  }

  async function recruitmentList(query) {
    const status = query.get('status') || '';
    const params = status ? { status } : {};
    const list = await API.getRecruitments(params);
    const filters = [
      { label: '全部', value: '' },
      { label: '报名中', value: 'REGISTRATION_OPEN' },
      { label: '已发布', value: 'PUBLISHED' },
      { label: '报名结束', value: 'REGISTRATION_CLOSED' }
    ];

    return {
      html: `
        ${chips(filters, status)}
        ${list.length === 0 ? '<div class="empty">暂无符合条件的招新活动</div>' : ''}
        <div class="grid">
          ${list.map((item) => `
            <section class="card clickable" data-recruitment-id="${item.id}">
              <div class="row-between"><div class="card-title">${e(item.name)}</div>${UI.statusTag(item.status)}</div>
              <div class="muted">${e(item.clubName)} · ${e(item.semesterName)}</div>
              <div class="muted">${e(item.description || '-')}</div>
              <div class="row-between" style="margin-top:8px">
                <span class="muted">截止：${e(UI.formatTime(item.endAt))}</span>
                <span class="tag">名额 ${e(item.quota)}</span>
              </div>
            </section>
          `).join('')}
        </div>
      `,
      mounted(root) {
        bindChips(root, '/recruitments', 'status');
        root.querySelectorAll('[data-recruitment-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/recruitments/${item.dataset.recruitmentId}`));
        });
      }
    };
  }

  async function recruitmentDetail(id) {
    const [recruitment, formSchema] = await Promise.all([
      API.getRecruitment(id),
      API.getFormSchema(id)
    ]);

    return {
      html: `
        ${cardShell(recruitment.name, `
          <div class="row-between">
            <div class="muted">${e(recruitment.clubName)} · ${e(recruitment.semesterName)}</div>
            ${UI.statusTag(recruitment.status)}
          </div>
          <div style="margin:8px 0">${e(recruitment.description || '-')}</div>
          <div class="section-title">报名信息</div>
          ${kv('recruitmentId', recruitment.id)}
          ${kv('startAt', UI.formatTime(recruitment.startAt))}
          ${kv('endAt', UI.formatTime(recruitment.endAt))}
          ${kv('quota', recruitment.quota)}
          ${kv('needReview', recruitment.needReview ? '是' : '否')}
          ${kv('allowWithdraw', recruitment.allowWithdraw ? '是' : '否')}
          ${kv('waitlistEnabled', recruitment.waitlistEnabled ? '是' : '否')}
          <div class="section-title">formSchema.fields</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>key</th><th>label</th><th>type</th><th>required</th></tr></thead>
              <tbody>
                ${(formSchema.fields || []).map((field) => `
                  <tr><td>${e(field.key)}</td><td>${e(field.label)}</td><td>${e(field.type)}</td><td>${field.required ? '是' : '否'}</td></tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="actions"><button class="btn btn-primary" id="applyBtn">立即报名</button></div>
        `)}
      `,
      mounted(root) {
        root.querySelector('#applyBtn').addEventListener('click', async () => {
          try {
            const result = await API.precheckApplication(recruitment.id);
            if (!result.eligible) {
              UI.toast('当前不可报名');
              return;
            }
            UI.go(`/applications/new?recruitmentId=${recruitment.id}`);
          } catch (error) {
            UI.toast(error.message);
          }
        });
      }
    };
  }

  function formFieldHtml(field) {
    const key = e(field.key);
    const label = e(field.label || field.key);
    const required = field.required ? '<span class="required"> *</span>' : '';
    let control = '';

    if (field.type === 'textarea') {
      control = `<textarea class="form-textarea" data-field-key="${key}" maxlength="${field.maxLength || 500}" placeholder="请输入${label}"></textarea>`;
    } else if (field.type === 'select') {
      control = `<select class="form-select" data-field-key="${key}">
        <option value="">请选择${label}</option>
        ${(field.options || []).map((option) => `<option value="${e(option)}">${e(option)}</option>`).join('')}
      </select>`;
    } else {
      control = `<input class="form-input" data-field-key="${key}" maxlength="${field.maxLength || 200}" placeholder="请输入${label}" />`;
    }

    return `<div class="form-item"><label class="form-label">${label}${required}</label>${control}</div>`;
  }

  async function applicationForm(query) {
    const recruitmentId = Number(query.get('recruitmentId'));
    const [recruitment, formSchema] = await Promise.all([
      API.getRecruitment(recruitmentId),
      API.getFormSchema(recruitmentId)
    ]);

    return {
      html: `
        ${cardShell(`报名：${recruitment.name}`, `
          ${kv('recruitmentId', recruitmentId)}
          <form id="applicationForm">
            ${(formSchema.fields || []).map(formFieldHtml).join('')}
            <div class="form-item">
              <label class="form-label">attachmentIds（逗号分隔）</label>
              <input class="form-input" id="attachmentIds" placeholder="如 1,2" />
            </div>
            <label class="form-label">
              <input type="checkbox" id="consent" /> 我已阅读并同意隐私政策，consentVersion = v1.0
            </label>
            <div class="actions">
              <button class="btn btn-primary" id="submitBtn" type="submit">提交报名</button>
              <button class="btn btn-ghost" type="button" id="backBtn">返回详情</button>
            </div>
          </form>
        `)}
      `,
      mounted(root) {
        root.querySelector('#backBtn').addEventListener('click', () => UI.go(`/recruitments/${recruitmentId}`));
        root.querySelector('#applicationForm').addEventListener('submit', async (event) => {
          event.preventDefault();
          const formData = {};
          root.querySelectorAll('[data-field-key]').forEach((input) => {
            formData[input.dataset.fieldKey] = input.value.trim();
          });
          const attachmentIds = root.querySelector('#attachmentIds').value
            .split(',')
            .map((item) => Number(item.trim()))
            .filter((item) => Number.isInteger(item) && item > 0);
          const consent = root.querySelector('#consent').checked;

          if (!consent) {
            UI.toast('请先同意隐私政策');
            return;
          }

          const button = root.querySelector('#submitBtn');
          button.disabled = true;
          try {
            await API.precheckApplication(recruitmentId);
            const application = await API.submitApplication({
              recruitmentId,
              formData,
              attachmentIds,
              consentVersion: 'v1.0'
            });
            UI.go(`/applications/${application.id}`);
          } catch (error) {
            UI.toast(error.message);
          } finally {
            button.disabled = false;
          }
        });
      }
    };
  }

  async function applicationList(query) {
    const status = query.get('status') || '';
    const list = await API.getMyApplications(status);
    const filters = [
      { label: '全部', value: '' },
      { label: '待审核', value: 'PENDING_REVIEW' },
      { label: '候补中', value: 'WAITLISTED' },
      { label: '已通过', value: 'APPROVED' },
      { label: '已确认', value: 'CONFIRMED' },
      { label: '已拒绝', value: 'REJECTED' },
      { label: '已撤销', value: 'WITHDRAWN' }
    ];

    return {
      html: `
        ${chips(filters, status)}
        ${list.length === 0 ? '<div class="empty">暂无报名记录</div>' : ''}
        <div class="grid">
          ${list.map((item) => `
            <section class="card clickable" data-application-id="${item.id}">
              <div class="row-between"><div class="card-title">${e(item.recruitmentName)}</div>${UI.statusTag(item.status)}</div>
              <div class="muted">${e(item.clubName)}</div>
              <div class="muted">applicationNo：${e(item.applicationNo)}</div>
              <div class="muted">submittedAt：${e(UI.formatTime(item.submittedAt))}</div>
            </section>
          `).join('')}
        </div>
      `,
      mounted(root) {
        bindChips(root, '/applications', 'status');
        root.querySelectorAll('[data-application-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/applications/${item.dataset.applicationId}`));
        });
      }
    };
  }

  async function applicationDetail(id) {
    const application = await API.getApplication(id);
    return {
      html: `
        ${cardShell(application.recruitmentName, `
          <div class="row-between"><div class="muted">applicationNo：${e(application.applicationNo)}</div>${UI.statusTag(application.status)}</div>
          ${kv('submittedAt', UI.formatTime(application.submittedAt))}
          ${kv('reviewedAt', UI.formatTime(application.reviewedAt))}
          ${kv('version', application.version)}
          ${kv('waitlistRank', application.waitlistRank)}
          <div class="section-title">formData</div>
          ${Object.keys(application.formData || {}).map((key) => kv(key, application.formData[key])).join('')}
          <div class="section-title">attachmentIds</div>
          <div class="wrap">${(application.attachmentIds || []).map((item) => `<span class="tag">${e(item)}</span>`).join('') || '<span class="muted">无附件</span>'}</div>
          ${application.rejectReason ? `<div class="danger-text" style="margin-top:12px">拒绝原因：${e(application.rejectReason)}</div>` : ''}
          <div class="actions">
            <button class="btn btn-danger" id="withdrawBtn">撤销报名</button>
            <button class="btn btn-primary" id="confirmBtn">确认录取</button>
          </div>
        `)}
      `,
      mounted(root) {
        root.querySelector('#withdrawBtn').addEventListener('click', async () => {
          try {
            await API.withdrawApplication(application.id, { version: application.version });
            UI.toast('已撤销');
            UI.go('/applications');
          } catch (error) { UI.toast(error.message); }
        });
        root.querySelector('#confirmBtn').addEventListener('click', async () => {
          try {
            await API.confirmApplication(application.id, { version: application.version });
            UI.toast('已确认');
            UI.go('/applications');
          } catch (error) { UI.toast(error.message); }
        });
      }
    };
  }

  async function reviewList(query) {
    const status = query.get('status') || '';
    const params = status ? { status } : {};
    const list = await API.getReviewApplications(params);
    const filters = [
      { label: '全部', value: '' },
      { label: '待审核', value: 'PENDING_REVIEW' },
      { label: '候补中', value: 'WAITLISTED' },
      { label: '已通过', value: 'APPROVED' },
      { label: '已拒绝', value: 'REJECTED' }
    ];

    return {
      html: `
        ${chips(filters, status)}
        ${list.length === 0 ? '<div class="empty">暂无报名记录</div>' : ''}
        <div class="grid">
          ${list.map((item) => `
            <section class="card clickable" data-application-id="${item.id}">
              <div class="row-between"><div class="card-title">${e(item.studentName)}</div>${UI.statusTag(item.status)}</div>
              <div class="muted">studentNo：${e(item.studentNo)}</div>
              <div class="muted">${e(item.collegeCode)} · ${e(item.grade)} · ${e(item.className)}</div>
              <div class="muted">${e(item.recruitmentName)} · ${e(item.clubName)}</div>
              <div class="muted">applicationNo：${e(item.applicationNo)}</div>
            </section>
          `).join('')}
        </div>
      `,
      mounted(root) {
        bindChips(root, '/reviews', 'status');
        root.querySelectorAll('[data-application-id]').forEach((item) => {
          item.addEventListener('click', () => UI.go(`/reviews/${item.dataset.applicationId}`));
        });
      }
    };
  }

  async function reviewDetail(id) {
    const application = await API.getReviewApplication(id);
    return {
      html: `
        ${cardShell(`审核：${application.studentName}`, `
          <div class="row-between"><div class="muted">applicationNo：${e(application.applicationNo)}</div>${UI.statusTag(application.status)}</div>
          ${kv('studentNo', application.studentNo)}
          ${kv('recruitmentName', application.recruitmentName)}
          ${kv('version', application.version)}
          ${kv('waitlistRank', application.waitlistRank)}
          <div class="section-title">formData</div>
          ${Object.keys(application.formData || {}).map((key) => kv(key, application.formData[key])).join('')}
          <div class="form-item">
            <label class="form-label">comment（拒绝时必填）</label>
            <textarea class="form-textarea" id="comment" placeholder="填写审核意见"></textarea>
          </div>
          <div class="actions">
            <button class="btn btn-ghost" id="approveBtn">通过</button>
            <button class="btn btn-ghost" id="waitlistBtn">候补</button>
            <button class="btn btn-danger" id="rejectBtn">拒绝</button>
          </div>
        `)}
        ${cardShell('审核记录', `
          ${(application.logs || []).map((log) => `
            <div class="kv">
              <span class="k">${e(log.action)} · ${e(UI.formatTime(log.createdAt))}</span>
              <span class="v">${e(log.fromStatus)} → ${e(log.toStatus)}</span>
            </div>
          `).join('') || '<div class="muted">暂无审核记录</div>'}
        `)}
      `,
      mounted(root) {
        async function act(fn) {
          try {
            await fn();
            UI.toast('处理成功');
            UI.go('/reviews');
          } catch (error) { UI.toast(error.message); }
        }
        root.querySelector('#approveBtn').addEventListener('click', () => act(() => API.reviewDecision(application.id, {
          decision: 'APPROVE', comment: root.querySelector('#comment').value, version: application.version
        })));
        root.querySelector('#rejectBtn').addEventListener('click', () => act(() => API.reviewDecision(application.id, {
          decision: 'REJECT', comment: root.querySelector('#comment').value, version: application.version
        })));
        root.querySelector('#waitlistBtn').addEventListener('click', () => act(() => API.reviewWaitlist(application.id, {
          comment: root.querySelector('#comment').value, version: application.version
        })));
      }
    };
  }

  async function notificationList() {
    const [list, unread] = await Promise.all([API.getNotifications(), API.getUnreadCount()]);
    return {
      html: `
        <div class="row-between card">
          <div class="card-title">消息通知</div>
          <div class="wrap">
            <span class="tag">未读 ${e(unread.count)}</span>
            <button class="btn btn-ghost" id="markAllBtn">全部已读</button>
          </div>
        </div>
        ${list.length === 0 ? '<div class="empty">暂无消息</div>' : ''}
        ${list.map((item) => `
          <section class="card clickable" data-notification-id="${item.id}">
            <div class="row-between"><div class="card-title">${e(item.title)}</div>${UI.statusTag(item.status)}</div>
            <div>${e(item.content)}</div>
            <div class="muted">createdAt：${e(UI.formatTime(item.createdAt))}</div>
            <div class="muted">relatedType：${e(item.relatedType)} · relatedId：${e(item.relatedId)}</div>
          </section>
        `).join('')}
      `,
      mounted(root) {
        root.querySelectorAll('[data-notification-id]').forEach((item) => {
          item.addEventListener('click', async () => {
            try {
              await API.markNotificationRead(item.dataset.notificationId);
              UI.go('/notifications');
            } catch (error) { UI.toast(error.message); }
          });
        });
        root.querySelector('#markAllBtn').addEventListener('click', async () => {
          try {
            await API.markAllNotificationsRead();
            UI.go('/notifications');
          } catch (error) { UI.toast(error.message); }
        });
      }
    };
  }

  async function profile() {
    const profile = await API.getProfile();
    const student = profile.student || {};
    return {
      html: `
        ${cardShell(profile.displayName || '-', `
          <div class="wrap">
            ${(profile.roles || []).map((role) => `<span class="tag">${e(role)}</span>`).join('')}
            ${(profile.dataScopes || []).map((scope) => `<span class="tag">${e(scope)}</span>`).join('')}
          </div>
          <div class="section-title">学籍信息</div>
          ${kv('studentNo', student.studentNo)}
          ${kv('collegeCode', student.collegeCode)}
          ${kv('majorCode', student.majorCode)}
          ${kv('grade', student.grade)}
          ${kv('className', student.className)}
          ${kv('enrollmentStatus', student.enrollmentStatus)}
          ${kv('identityVerified', profile.identityVerified ? '是' : '否')}
        `)}
        ${cardShell('联系方式', `
          <form id="profileForm">
            <div class="form-item"><label class="form-label">displayName</label><input class="form-input" name="displayName" value="${e(profile.displayName)}" /></div>
            <div class="form-item"><label class="form-label">phone</label><input class="form-input" name="phone" value="${e(profile.phone)}" /></div>
            <div class="form-item"><label class="form-label">email</label><input class="form-input" name="email" value="${e(profile.email)}" /></div>
            <button class="btn btn-primary" type="submit">保存资料</button>
          </form>
          <div class="actions">
            <button class="btn btn-ghost" id="consentBtn">同意隐私政策 v1.0</button>
            <button class="btn btn-ghost" id="adminBtn">进入管理概览</button>
            <button class="btn btn-ghost" id="loginBtn">切换身份</button>
          </div>
        `)}
      `,
      mounted(root) {
        root.querySelector('#profileForm').addEventListener('submit', async (event) => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.target));
          try {
            await API.updateProfile(data);
            UI.toast('已保存');
          } catch (error) { UI.toast(error.message); }
        });
        root.querySelector('#consentBtn').addEventListener('click', async () => {
          try {
            await API.addConsent({ agreed: true });
            UI.toast('已记录授权');
          } catch (error) { UI.toast(error.message); }
        });
        root.querySelector('#adminBtn').addEventListener('click', () => UI.go('/admin'));
        root.querySelector('#loginBtn').addEventListener('click', () => UI.go('/login'));
      }
    };
  }

  function fieldRowHtml() {
    return `
      <div class="field-editor" data-field-row>
        <input class="form-input" data-f-key placeholder="key，如 reason" />
        <input class="form-input" data-f-label placeholder="label，如 报名理由" />
        <select class="form-select" data-f-type>
          <option value="input">input</option>
          <option value="textarea">textarea</option>
          <option value="select">select</option>
        </select>
        <input class="form-input" data-f-options placeholder="select 选项，逗号分隔" />
        <label class="form-label inline"><input type="checkbox" data-f-required /> required</label>
        <button type="button" class="btn btn-danger" data-remove-field>移除</button>
      </div>
    `;
  }

  function localInputValue(date) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  async function recruitmentForm() {
    const [clubs, semesters, profile] = await Promise.all([
      API.getClubs(),
      API.getSemesters(),
      API.getProfile()
    ]);
    const roles = profile.roles || [];
    const isUniAdmin = roles.includes('UNI_ADMIN') || roles.includes('SYS_ADMIN');
    const managedScope = (profile.dataScopes || []).find((scope) => /^CLUB:\d+$/.test(scope));
    const defaultClubId = managedScope ? Number(managedScope.split(':')[1]) : (clubs[0] && clubs[0].id);
    const activeSemester = semesters.find((item) => item.status === 'ACTIVE') || semesters[0];
    const start = localInputValue(new Date(Date.now() + 60 * 60 * 1000));
    const end = localInputValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

    return {
      html: `
        <div class="hero"><h1>发布招新报名</h1><p>创建招新活动、配置报名表单，并提交审核或直接发布</p></div>
        ${cardShell('招新活动信息', `
          <form id="recruitmentForm">
            <div class="form-item">
              <label class="form-label">clubId</label>
              <select class="form-select" name="clubId">
                ${clubs.map((club) => `<option value="${club.id}" ${club.id === defaultClubId ? 'selected' : ''}>${e(club.name)}（${e(club.id)}）</option>`).join('')}
              </select>
            </div>
            <div class="form-item">
              <label class="form-label">semesterId</label>
              <select class="form-select" name="semesterId">
                ${semesters.map((item) => `<option value="${item.id}" ${item.id === activeSemester.id ? 'selected' : ''}>${e(item.name)}（${e(item.status)}）</option>`).join('')}
              </select>
            </div>
            <div class="form-item"><label class="form-label">name</label><input class="form-input" name="name" placeholder="如 2026 秋季招新" /></div>
            <div class="form-item"><label class="form-label">description</label><textarea class="form-textarea" name="description" placeholder="招新说明"></textarea></div>
            <div class="form-item"><label class="form-label">startAt</label><input class="form-input" type="datetime-local" name="startAt" value="${e(start)}" /></div>
            <div class="form-item"><label class="form-label">endAt</label><input class="form-input" type="datetime-local" name="endAt" value="${e(end)}" /></div>
            <div class="form-item"><label class="form-label">quota</label><input class="form-input" type="number" name="quota" value="50" min="1" /></div>
            <div class="wrap" style="margin-bottom:16px">
              <label class="form-label inline"><input type="checkbox" name="needReview" checked /> needReview</label>
              <label class="form-label inline"><input type="checkbox" name="allowWithdraw" checked /> allowWithdraw</label>
              <label class="form-label inline"><input type="checkbox" name="allowModify" /> allowModify</label>
              <label class="form-label inline"><input type="checkbox" name="waitlistEnabled" checked /> waitlistEnabled</label>
            </div>

            <div class="section-title">formSchema.fields</div>
            <div id="fieldRows">${fieldRowHtml()}</div>
            <button class="btn btn-ghost" type="button" id="addFieldBtn">添加表单字段</button>

            <div class="actions">
              <button class="btn btn-primary" type="submit" id="createBtn">${isUniAdmin ? '创建并发布报名' : '创建并提交审核'}</button>
              <button class="btn btn-ghost" type="button" id="manageBtn">招新管理</button>
            </div>
          </form>
        `)}
      `,
      mounted(root) {
        const fieldRows = root.querySelector('#fieldRows');
        root.querySelector('#addFieldBtn').addEventListener('click', () => {
          fieldRows.insertAdjacentHTML('beforeend', fieldRowHtml());
        });
        fieldRows.addEventListener('click', (event) => {
          if (event.target.matches('[data-remove-field]')) {
            event.target.closest('[data-field-row]').remove();
          }
        });
        root.querySelector('#manageBtn').addEventListener('click', () => UI.go('/recruitments/manage'));

        root.querySelector('#recruitmentForm').addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = new FormData(event.target);
          const fields = [];

          root.querySelectorAll('[data-field-row]').forEach((row) => {
            const key = row.querySelector('[data-f-key]').value.trim();
            const label = row.querySelector('[data-f-label]').value.trim();
            const type = row.querySelector('[data-f-type]').value;
            const required = row.querySelector('[data-f-required]').checked;
            if (!key || !label) return;
            const field = { key, label, type, required };
            if (type === 'select') {
              field.options = row.querySelector('[data-f-options]').value
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean);
            }
            fields.push(field);
          });

          if (fields.length === 0) {
            UI.toast('至少配置一个报名表单字段');
            return;
          }

          const payload = {
            clubId: Number(form.get('clubId')),
            semesterId: Number(form.get('semesterId')),
            name: String(form.get('name') || '').trim(),
            description: String(form.get('description') || '').trim(),
            startAt: new Date(form.get('startAt')).toISOString(),
            endAt: new Date(form.get('endAt')).toISOString(),
            quota: Number(form.get('quota')),
            needReview: form.has('needReview'),
            allowWithdraw: form.has('allowWithdraw'),
            allowModify: form.has('allowModify'),
            waitlistEnabled: form.has('waitlistEnabled'),
            formSchema: { fields }
          };

          const button = root.querySelector('#createBtn');
          button.disabled = true;
          try {
            const created = await API.createRecruitment(payload);
            await API.submitRecruitmentReview(created.id);
            if (isUniAdmin) {
              await API.reviewRecruitment(created.id, { decision: 'APPROVE', comment: '校级管理员创建，直接审核通过' });
              await API.publishRecruitment(created.id);
              UI.toast('已创建并发布报名');
            } else {
              UI.toast('已提交校级审核');
            }
            UI.go(`/recruitments/${created.id}`);
          } catch (error) {
            UI.toast(error.message);
          } finally {
            button.disabled = false;
          }
        });
      }
    };
  }

  async function recruitmentManage() {
    const [list, profile] = await Promise.all([API.getRecruitments(), API.getProfile()]);
    const roles = profile.roles || [];
    const isUniAdmin = roles.includes('UNI_ADMIN') || roles.includes('SYS_ADMIN');

    function actions(item) {
      const buttons = [];
      if (item.status === 'DRAFT') buttons.push(`<button class="btn btn-ghost" data-action="submit" data-id="${item.id}">提交审核</button>`);
      if (item.status === 'PENDING_REVIEW' && isUniAdmin) buttons.push(`<button class="btn btn-primary" data-action="approve" data-id="${item.id}">校级审核通过</button>`);
      if (item.status === 'PUBLISHED' || item.status === 'REGISTRATION_CLOSED') buttons.push(`<button class="btn btn-ghost" data-action="publish" data-id="${item.id}">开启报名</button>`);
      if (item.status === 'REGISTRATION_OPEN') buttons.push(`<button class="btn btn-ghost" data-action="pause" data-id="${item.id}">暂停</button>`);
      if (['PUBLISHED', 'REGISTRATION_OPEN', 'PAUSED'].includes(item.status)) buttons.push(`<button class="btn btn-danger" data-action="end" data-id="${item.id}">结束</button>`);
      return buttons.join('');
    }

    return {
      html: `
        <div class="hero"><h1>招新管理</h1><p>创建招新、提交审核、校级审核与发布报名</p></div>
        <div class="actions">
          <button class="btn btn-primary" id="createBtn">新建招新活动</button>
          <button class="btn btn-ghost" id="adminBtn">管理概览</button>
        </div>
        ${list.length === 0 ? '<div class="empty">暂无招新活动</div>' : ''}
        ${list.map((item) => `
          <section class="card">
            <div class="row-between"><div class="card-title">${e(item.name)}</div>${UI.statusTag(item.status)}</div>
            <div class="muted">recruitmentId：${e(item.id)} · clubId：${e(item.clubId)} · semesterId：${e(item.semesterId)}</div>
            <div class="muted">startAt：${e(UI.formatTime(item.startAt))} · endAt：${e(UI.formatTime(item.endAt))}</div>
            <div class="muted">quota：${e(item.quota)} · needReview：${item.needReview ? '是' : '否'} · waitlistEnabled：${item.waitlistEnabled ? '是' : '否'}</div>
            <div class="actions">${actions(item)}</div>
          </section>
        `).join('')}
      `,
      mounted(root) {
        root.querySelector('#createBtn').addEventListener('click', () => UI.go('/recruitments/new'));
        root.querySelector('#adminBtn').addEventListener('click', () => UI.go('/admin'));
        root.querySelectorAll('[data-action]').forEach((button) => {
          button.addEventListener('click', async () => {
            const id = Number(button.dataset.id);
            const actionMap = {
              submit: () => API.submitRecruitmentReview(id),
              approve: () => API.reviewRecruitment(id, { decision: 'APPROVE', comment: '审核通过' }),
              publish: () => API.publishRecruitment(id),
              pause: () => API.pauseRecruitment(id),
              end: () => API.endRecruitment(id)
            };
            try {
              await actionMap[button.dataset.action]();
              UI.toast('操作成功');
              UI.go('/recruitments/manage');
            } catch (error) { UI.toast(error.message); }
          });
        });
      }
    };
  }

  async function admin() {
    const [overview, recruitments] = await Promise.all([API.getStatsOverview(), API.getRecruitments()]);
    const cards = [
      ['clubCount', '活跃社团'], ['recruitmentCount', '招新活动'], ['openRecruitmentCount', '报名中'],
      ['applicationCount', '报名总数'], ['approvedCount', '已通过'], ['pendingReviewCount', '待审核']
    ];

    return {
      html: `
        <div class="hero"><h1>校级管理概览</h1><p>字段对应 stats/overview 接口</p></div>
        <div class="stats-grid">
          ${cards.map(([key, label]) => `
            <div class="stat-card"><div class="stat-value">${e(overview[key])}</div><div class="stat-label">${e(label)} · ${e(key)}</div></div>
          `).join('')}
        </div>
        <div class="actions"><button class="btn btn-ghost" id="reviewBtn">前往报名审核</button></div>
        <div class="section-title">招新活动状态管理</div>
        ${recruitments.map((item) => `
          <section class="card">
            <div class="row-between"><div class="card-title">${e(item.name)}</div>${UI.statusTag(item.status)}</div>
            <div class="muted">recruitmentId：${e(item.id)} · clubId：${e(item.clubId)}</div>
            <div class="muted">quota：${e(item.quota)} · status：${e(item.status)}</div>
            <div class="actions">
              <button class="btn btn-ghost" data-action="publish" data-id="${item.id}">发布/开报名</button>
              <button class="btn btn-ghost" data-action="pause" data-id="${item.id}">暂停</button>
              <button class="btn btn-danger" data-action="end" data-id="${item.id}">结束</button>
            </div>
          </section>
        `).join('')}
      `,
      mounted(root) {
        root.querySelector('#reviewBtn').addEventListener('click', () => UI.go('/reviews'));
        root.querySelectorAll('[data-action]').forEach((button) => {
          button.addEventListener('click', async () => {
            const id = button.dataset.id;
            const actions = {
              publish: API.publishRecruitment,
              pause: API.pauseRecruitment,
              end: API.endRecruitment
            };
            try {
              await actions[button.dataset.action](id);
              UI.toast('操作成功');
              UI.go('/admin');
            } catch (error) { UI.toast(error.message); }
          });
        });
      }
    };
  }

  return {
    login,
    home,
    clubDetail,
    recruitmentList,
    recruitmentDetail,
    recruitmentForm,
    recruitmentManage,
    applicationForm,
    applicationList,
    applicationDetail,
    reviewList,
    reviewDetail,
    notificationList,
    profile,
    admin
  };
})();
