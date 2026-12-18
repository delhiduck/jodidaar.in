// portal_core.js — Persistent Session Cookies, API Client, Auth & Dynamic Role Menu
const JD = {
  API: 'https://api01.gogie.com/api.php',
  state: null,
  currentRoute: '#home',
  unverifiedEmail: ''
};

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getSessionToken() {
  const m = document.cookie.match(/(?:^|;\s*)jd_session=([a-f0-9]{64})/i);
  if (m) return m[1];
  try {
    const bk = sessionStorage.getItem('jd_session_tab');
    if (bk && /^[a-f0-9]{64}$/i.test(bk)) return bk;
  } catch (e) {}
  return '';
}

function setSessionToken(tok, rememberMe) {
  const sec = location.protocol === 'https:' ? '; Secure' : '';
  const maxAge = rememberMe ? '; Max-Age=' + (30 * 86400) : '';
  document.cookie = 'jd_session=' + encodeURIComponent(tok) + '; Path=/' + maxAge + '; SameSite=Lax' + sec;
  try { sessionStorage.setItem('jd_session_tab', tok); } catch (e) {}
}

function clearSessionToken() {
  const sec = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = 'jd_session=; Path=/; Max-Age=0; SameSite=Lax' + sec;
  try { sessionStorage.removeItem('jd_session_tab'); } catch (e) {}
}

async function apiCall(action, method = 'GET', body = null, extraQuery = '') {
  const headers = {};
  const tok = getSessionToken();
  if (tok) headers['X-Jodidaar-Session'] = tok;
  const opts = { method, credentials: 'include', headers };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(JD.API + '?action=' + encodeURIComponent(action) + (extraQuery ? '&' + extraQuery : ''), opts);
  return await res.json();
}

function showAuthAlert(msg, kind = 'info') {
  const el = document.getElementById('auth-alert');
  el.hidden = false;
  el.className = 'alert-box alert-' + kind;
  el.textContent = msg;
}

function switchAuthTab(mode) {
  const isReg = mode === 'register';
  document.getElementById('tab-signin').classList.toggle('active', !isReg);
  document.getElementById('tab-register').classList.toggle('active', isReg);
  document.getElementById('signin-form').hidden = isReg;
  document.getElementById('register-form').hidden = !isReg;
  document.getElementById('auth-alert').hidden = true;
}

function renderSidebar() {
  const st = JD.state;
  document.getElementById('sb-name').textContent = st.profile.full_name || 'Member';
  document.getElementById('sb-email').textContent = st.user.email + ' · ' + st.user.phone_e164;

  const groups = {
    member_core: { title: 'Member Menu', items: [] },
    roles: { title: 'My Assigned Roles', items: [] },
    gatekeeper: { title: 'Gatekeeper & Approvals', items: [] },
    operations: { title: 'Operations', items: [] },
    internal: { title: 'Internal Information', items: [] }
  };

  (st.menus || []).forEach(m => { if (groups[m.section]) groups[m.section].items.push(m); });
  (st.assigned_roles || []).forEach(r => {
    groups.roles.items.push({ label: r.display_name, route: '#role:' + r.role_slug, badge: Number(r.unread_messages || 0), badgeKind: 'msg' });
  });

  let html = '';
  Object.keys(groups).forEach(k => {
    const g = groups[k];
    if (!g.items.length) return;
    html += `<div class="menu-group-label">${esc(g.title)}</div><ul class="menu-list">`;
    g.items.forEach(it => {
      const act = JD.currentRoute === it.route ? ' active' : '';
      const bNum = Number(it.badge || 0);
      const bCls = it.badgeKind === 'msg' ? 'badge-pill' : 'badge-pill badge-urgent';
      const badgeHtml = bNum > 0 ? `<span class="${bCls}" title="${it.badgeKind === 'msg' ? 'Unread messages' : 'Pending requests'}">${bNum}</span>` : '';
      html += `<li><button type="button" class="menu-btn${act}" data-route="${esc(it.route)}"><span>${esc(it.label)}</span>${badgeHtml}</button></li>`;
    });
    html += `</ul>`;
  });

  const sb = document.getElementById('sb-menus');
  sb.innerHTML = html;
  sb.querySelectorAll('.menu-btn').forEach(btn => btn.addEventListener('click', () => navigatePortal(btn.getAttribute('data-route'))));
}
function navigatePortal(route) {
  JD.currentRoute = route || '#home';
  renderSidebar();
  if (JD.currentRoute.startsWith('#role:')) {
    renderRoleWorkspace(JD.currentRoute.slice(6));
  } else if (JD.currentRoute === '#profile') {
    renderProfileView();
  } else if (JD.currentRoute === '#volunteer') {
    renderVolunteerView();
  } else if (JD.currentRoute === '#meetings') {
    renderMeetingsView();
  } else if (JD.currentRoute === '#gatekeeper') {
    renderGatekeeperView();
  } else if (JD.currentRoute === '#gatekeeper-admin') {
    renderGatekeeperAdminView();
  } else if (JD.currentRoute === '#accounting') {
    renderAccountingView();
  } else if (JD.currentRoute === '#internal') {
    renderInternalView();
  } else if (JD.currentRoute === '#suggestions') {
    renderSuggestionsView();
  } else if (JD.currentRoute === '#donations') {
    renderDonationsView();
  } else {
    renderHomeView();
  }
}

async function refreshPortal(targetRoute) {
  const data = await apiCall('session_bootstrap');
  if (!data.ok || !data.authenticated) {
    clearSessionToken();
    document.getElementById('portal-root').hidden = true;
    document.getElementById('auth-view').hidden = false;
    document.getElementById('top-logout-btn').hidden = true;
    const chipOff = document.getElementById('top-member-chip');
    if (chipOff) { chipOff.hidden = true; chipOff.textContent = ''; }
    if (location.hash === '#register') switchAuthTab('register');
    else switchAuthTab('signin');
    return;
  }
  JD.state = data;
  document.getElementById('auth-view').hidden = true;
  document.getElementById('portal-root').hidden = false;
  document.getElementById('top-logout-btn').hidden = false;
  const chip = document.getElementById('top-member-chip');
  if (chip) {
    const nm = data.profile.full_name || data.user.email;
    chip.textContent = 'Signed in: ' + nm;
    chip.hidden = false;
  }
  navigatePortal(targetRoute || JD.currentRoute || '#home');
}

document.addEventListener('DOMContentLoaded', () => {
  // Show / hide password toggle (works on both Sign In and Create Account)
  document.querySelectorAll('.pw-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-pw-target'));
      if (!target) return;
      const showing = target.type === 'text';
      target.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-pressed', String(!showing));
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      target.focus();
    });
  });

  document.getElementById('tab-signin').addEventListener('click', () => switchAuthTab('signin'));
  document.getElementById('tab-register').addEventListener('click', () => switchAuthTab('register'));

  document.getElementById('signin-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('si-btn');
    btn.disabled = true;
    const email = document.getElementById('si-email').value.trim();
    const password = document.getElementById('si-password').value;
    const remember = document.getElementById('si-remember').checked;
    try {
      const res = await apiCall('login', 'POST', { email, password, remember_me: remember });
      if (!res.ok) {
        showAuthAlert(res.message || 'Sign-in failed.', 'error');
        if (res.error === 'email_unverified') {
          JD.unverifiedEmail = email;
          document.getElementById('resend-link-btn').hidden = false;
        }
        btn.disabled = false;
        return;
      }
      setSessionToken(res.session_token, remember);
      btn.disabled = false;
      await refreshPortal('#home');
    } catch (err) {
      showAuthAlert('Connection error. Please try again.', 'error');
      btn.disabled = false;
    }
  });

  document.getElementById('resend-link-btn').addEventListener('click', async () => {
    if (!JD.unverifiedEmail) return;
    const res = await apiCall('resend_verification', 'POST', { email: JD.unverifiedEmail });
    showAuthAlert(res.message || 'Sent.', res.ok ? 'ok' : 'error');
  });

  document.getElementById('register-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('rg-btn');
    btn.disabled = true;
    try {
      const res = await apiCall('register', 'POST', {
        full_name: document.getElementById('rg-name').value.trim(),
        email: document.getElementById('rg-email').value.trim(),
        phone: document.getElementById('rg-phone').value.trim(),
        password: document.getElementById('rg-password').value
      });
      showAuthAlert(res.message || (res.ok ? 'Check your email!' : 'Registration failed.'), res.ok ? 'ok' : 'error');
      if (res.ok) e.target.reset();
    } catch (err) {
      showAuthAlert('Connection error. Please try again.', 'error');
    }
    btn.disabled = false;
  });

  document.getElementById('top-logout-btn').addEventListener('click', async () => {
    try { await apiCall('logout', 'POST', {}); } catch (e) {}
    clearSessionToken();
    JD.state = null;
    location.href = 'index.html?public=1';
  });

  refreshPortal(location.hash && location.hash !== '#register' ? location.hash : '#home');
});
