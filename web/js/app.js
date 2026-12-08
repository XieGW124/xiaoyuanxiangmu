(function () {
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');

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
  };

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusText(status) {
    return STATUS_TEXT[status] || status || '-';
  }

  function statusTag(status) {
    return `<span class="status-tag status-${escapeHtml(status)}">${escapeHtml(statusText(status))}</span>`;
  }

  function formatTime(value) {
    if (!value) return '-';
    return String(value).replace('T', ' ').slice(0, 16);
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { toastEl.hidden = true; }, 2400);
  }

  function go(path) {
    location.hash = '#' + path;
  }

  window.UI = { escapeHtml, statusText, statusTag, formatTime, toast, go };

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, queryString] = raw.split('?');
    return {
      path: '/' + (path || 'login'),
      query: new URLSearchParams(queryString || '')
    };
  }

  function resolve(path) {
    const routes = [
      [/^\/login$/, (query) => window.Pages.login(query)],
      [/^\/home$/, (query) => window.Pages.home(query)],
      [/^\/clubs\/(\d+)$/, (id, query) => window.Pages.clubDetail(id, query)],
      [/^\/recruitments$/, (query) => window.Pages.recruitmentList(query)],
      [/^\/recruitments\/new$/, (query) => window.Pages.recruitmentForm(query)],
      [/^\/recruitments\/manage$/, (query) => window.Pages.recruitmentManage(query)],
      [/^\/recruitments\/(\d+)$/, (id, query) => window.Pages.recruitmentDetail(id, query)],
      [/^\/applications\/new$/, (query) => window.Pages.applicationForm(query)],
      [/^\/applications$/, (query) => window.Pages.applicationList(query)],
      [/^\/applications\/(\d+)$/, (id, query) => window.Pages.applicationDetail(id, query)],
      [/^\/reviews$/, (query) => window.Pages.reviewList(query)],
      [/^\/reviews\/(\d+)$/, (id, query) => window.Pages.reviewDetail(id, query)],
      [/^\/notifications$/, (query) => window.Pages.notificationList(query)],
      [/^\/profile$/, (query) => window.Pages.profile(query)],
      [/^\/admin$/, (query) => window.Pages.admin(query)]
    ];

    for (const [pattern, handler] of routes) {
      const match = pattern.exec(path);
      if (match) return { handler, args: match.slice(1) };
    }
    return { handler: (query) => window.Pages.home(query), args: [] };
  }

  function highlightNav(path) {
    document.querySelectorAll('#nav a').forEach((link) => {
      const href = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', href === path || (href !== '/home' && path.startsWith(href)));
    });
  }

  async function render() {
    const { path, query } = parseHash();
    highlightNav(path);
    app.innerHTML = '<div class="loading">页面加载中...</div>';

    const route = resolve(path);
    try {
      const view = await route.handler(...route.args, query);
      app.innerHTML = view.html;
      if (view.mounted) view.mounted(app);
    } catch (error) {
      app.innerHTML = `<div class="card"><div class="card-title">页面加载失败</div><div class="danger-text">${escapeHtml(error.message)}</div><div class="actions"><button class="btn btn-primary" onclick="location.hash='#/home'">返回首页</button></div></div>`;
    }
  }

  window.addEventListener('hashchange', render);
  if (!location.hash) location.hash = '#/login';
  render();
})();
