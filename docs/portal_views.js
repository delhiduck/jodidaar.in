// portal_views.js — Member Homepage, Profile, Role Volunteering & Role Inbox

function renderHomeView() {
  const st = JD.state, p = st.profile, gk = st.gatekeeper;
  let banners = '';
  if (!p.is_complete) {
    banners += `<div class="alert-box alert-info"><strong>Welcome!</strong> You hold a temporary <em>Provisional Member</em> role. Complete your profile details so we can recommend roles for your age and background. <button type="button" class="small-btn" style="margin-left:8px" onclick="navigatePortal('#profile')">Complete Profile →</button></div>`;
  }
  if (gk.is_gatekeeper && gk.total_pending > 0) {
    banners += `<div class="alert-box alert-ok"><strong>Gatekeeper Queue:</strong> ${gk.total_pending} pending role request(s) await your approval. <button type="button" class="small-btn" style="margin-left:8px" onclick="navigatePortal('#gatekeeper')">Review (${gk.total_pending}) →</button></div>`;
  }

  const rolesHtml = (st.assigned_roles || [])
    .filter(r => r.role_slug !== 'provisional_member')
    .map(r => `
    <article class="item-card">
      <div class="tag-row">
        <span class="pill">${esc(r.category)}</span>
        ${r.is_temporary ? '<span class="pill pill-gold">Temporary</span>' : '<span class="pill pill-ok">Active Role</span>'}
        ${Number(r.unread_messages) > 0 ? `<span class="pill pill-warn">${Number(r.unread_messages)} unread</span>` : ''}
      </div>
      <h3 style="margin:0;color:var(--purple-dark)">${esc(r.display_name)}</h3>
      <p style="margin:0;color:var(--muted);font-size:.9rem">${esc(r.summary)}</p>
      <div><button type="button" class="small-btn secondary" onclick="navigatePortal('#role:${esc(r.role_slug)}')">Open Messages &amp; Workspace →</button></div>
    </article>`).join('');

  const appsHtml = (st.pending_applications || []).length
    ? st.pending_applications.map(a => `<div class="msg-item"><strong>${esc(a.display_name)}</strong> — <span class="pill ${a.status === 'approved' ? 'pill-ok' : 'pill-gold'}">${esc(a.status)}</span>${a.gatekeeper_note ? `<div style="margin-top:6px;font-size:.86rem;color:var(--muted)">Note: ${esc(a.gatekeeper_note)}</div>` : ''}</div>`).join('')
    : `<p style="color:var(--muted);margin:0">No volunteer role requests submitted yet.</p>`;

  document.getElementById('portal-content').innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Member Homepage</p>
      <h2>Namaste, ${esc(p.preferred_name || p.full_name || 'Member')}</h2>
      <p style="color:var(--muted)">Confirmed phone: <strong>${esc(st.user.phone_e164)}</strong> · Email: <strong>${esc(st.user.email)}</strong></p>
      ${banners}
      <div class="button-group" style="margin-top:12px">
        <button type="button" class="button button-gold" onclick="navigatePortal('#volunteer')">Volunteer for a Role →</button>
        <button type="button" class="button" style="border-color:var(--purple);color:var(--purple);background:#fff" onclick="navigatePortal('#meetings')">Common Areas &amp; Meetings</button>
        <button type="button" class="button" style="border-color:var(--line);background:#fff" onclick="navigatePortal('#profile')">My Profile</button>
      </div>
    </section>
    <section class="panel-card"><h3 style="color:var(--purple);margin-bottom:6px">My Assigned Roles</h3><div class="cards-grid">${rolesHtml}</div></section>
    <section class="panel-card"><h3 style="color:var(--purple);margin-bottom:10px">My Role Requests</h3>${appsHtml}</section>`;
}
function renderProfileView() {
  const p = JD.state.profile;
  const bgs = [
    ['school_student', 'School Student (15–18)'], ['college_youth', 'College / University Youth'],
    ['young_professional', 'Young Working Professional'], ['experienced_professional', 'Experienced Professional / Social Sector'],
    ['technology_digital', 'Technology & Digital'], ['finance_accounting', 'Accounting, Finance & Compliance'],
    ['retired_armed_forces', 'Veteran / Retired Armed Forces'], ['retired_civil_services', 'Retired Civil Services / Public Official'],
    ['senior_citizen', 'Senior Citizen / Community Elder'], ['institutional_rwa', 'RWA / Institutional Representative']
  ];
  const bgOpts = bgs.map(([k, l]) => `<option value="${k}" ${p.background_category === k ? 'selected' : ''}>${l}</option>`).join('');

  document.getElementById('portal-content').innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Member Onboarding Details</p>
      <h2>Your background &amp; contribution profile</h2>
      <p style="color:var(--muted);font-size:.9rem">Respectful, non-intrusive details to help Gatekeepers review your role requests. (AI-Agent onboarding compatible.)</p>
      <div id="prof-msg" class="alert-box" hidden></div>
      <form id="prof-form" class="jd-form">
        <div class="form-row-2">
          <div class="field-group"><label>Full Name *</label><input name="full_name" required value="${esc(p.full_name)}"></div>
          <div class="field-group"><label>Preferred Name</label><input name="preferred_name" value="${esc(p.preferred_name)}"></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Age (Years) *</label><input name="age_years" type="number" min="13" max="115" required value="${esc(p.age_years ?? '')}"></div>
          <div class="field-group"><label>Background Category *</label><select name="background_category" required><option value="">Select…</option>${bgOpts}</select></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Current or Past Profession / Study *</label><input name="current_or_past_profession" required value="${esc(p.current_or_past_profession)}"></div>
          <div class="field-group"><label>Institution / Service / Org</label><input name="organization_or_institution" value="${esc(p.organization_or_institution)}"></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>City / Town *</label><input name="city" required value="${esc(p.city)}"></div>
          <div class="field-group"><label>State &amp; Locality</label><input name="locality_area" value="${esc(p.locality_area || p.state_region)}"></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Languages Spoken</label><input name="languages_spoken" value="${esc((p.languages_spoken || []).join(', '))}"></div>
          <div class="field-group"><label>Skills &amp; Strengths</label><input name="skills_and_strengths" value="${esc((p.skills_and_strengths || []).join(', '))}"></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Weekly Hours Available</label><input name="weekly_hours_available" type="number" min="1" max="60" value="${esc(p.weekly_hours_available ?? 4)}"></div>
          <div class="field-group"><label>Preferred Mode</label><select name="preferred_mode"><option value="hybrid" ${p.preferred_mode === 'hybrid' ? 'selected' : ''}>Hybrid</option><option value="in_person" ${p.preferred_mode === 'in_person' ? 'selected' : ''}>In-person</option><option value="online" ${p.preferred_mode === 'online' ? 'selected' : ''}>Online</option></select></div>
        </div>
        <div class="field-group"><label>How would you like to contribute?</label><textarea name="contribution_summary">${esc(p.contribution_summary)}</textarea></div>
        <div><button type="submit" class="button button-gold">Save Profile &amp; View Suggested Roles →</button></div>
      </form>
    </section>`;
  document.getElementById('prof-form').addEventListener('submit', async e => {
    e.preventDefault();
    const res = await apiCall('save_profile', 'POST', Object.fromEntries(new FormData(e.target).entries()));
    const m = document.getElementById('prof-msg'); m.hidden = false; m.className = 'alert-box ' + (res.ok ? 'alert-ok' : 'alert-error'); m.textContent = res.message || 'Saved.';
    if (res.ok) setTimeout(() => refreshPortal('#volunteer'), 700);
  });
}
async function renderVolunteerView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading open roles…</p></section>`;
  const d = await apiCall('roles_catalog');
  if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

  const cards = (d.roles || []).map(r => {
    const schemaFields = (r.form_schema || []).map(f => {
      if (f.type === 'select') {
        const opts = (f.options || []).map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
        return `<div class="field-group"><label>${esc(f.label)}</label><select data-qkey="${esc(f.key)}">${opts}</select></div>`;
      }
      return `<div class="field-group"><label>${esc(f.label)}</label><input data-qkey="${esc(f.key)}" required></div>`;
    }).join('');

    let actionHtml = '';
    if (r.held_status === 'active') {
      actionHtml = `<span class="pill pill-ok">✓ Assigned to You</span>`;
    } else if (r.latest_application && r.latest_application.status === 'pending') {
      actionHtml = `<span class="pill pill-gold">⏳ Waiting for Gatekeeper Approval</span>`;
    } else {
      actionHtml = `
        <details style="margin-top:6px">
          <summary class="small-btn" style="display:inline-flex;align-items:center;list-style:none">Volunteer for this Role →</summary>
          <form class="jd-form role-vol-form" data-slug="${esc(r.role_slug)}" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">
            ${schemaFields}
            <div class="field-group"><label>Why would you like to join this role?</label><textarea name="motivation_note" required placeholder="Brief note for this role's Gatekeeper…"></textarea></div>
            <div class="field-group"><label>Your availability</label><input name="availability_note" placeholder="e.g. Weekends / 4 hrs per week"></div>
            <button type="submit" class="small-btn">Submit Role Request →</button>
          </form>
        </details>`;
    }

    const ageStr = (r.min_age && r.max_age && r.max_age < 100) ? `Ages ${r.min_age}–${r.max_age}` : (r.min_age ? `Age ${r.min_age}+` : 'All Ages');
    return `
      <article class="item-card ${r.is_recommended ? 'recommended' : ''}">
        <div class="tag-row">
          <span class="pill">${esc(r.category)}</span>
          <span class="pill">${esc(ageStr)}</span>
          ${r.is_recommended ? '<span class="pill pill-gold">★ Suggested for You</span>' : ''}
        </div>
        <h3 style="margin:0;color:var(--purple-dark)">${esc(r.display_name)}</h3>
        <p style="margin:0;color:var(--muted);font-size:.89rem">${esc(r.summary)}</p>
        ${actionHtml}
      </article>`;
  }).join('');

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Volunteer for Roles</p>
      <h2>Choose one or more roles at Jodidaar</h2>
      <p style="color:var(--muted);font-size:.9rem">You may apply for multiple roles across community service, mentorship, 1-to-1 &amp; group meetings, accounting/payment authorization, and operations. Each role's Gatekeeper reviews and approves requests.</p>
      ${!JD.state.profile.is_complete ? `<div class="alert-box alert-info">Please <button type="button" class="small-btn" onclick="navigatePortal('#profile')">Complete Your Profile</button> first before submitting a role request.</div>` : ''}
      <div class="cards-grid">${cards}</div>
    </section>`;

  root.querySelectorAll('.role-vol-form').forEach(f => {
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const answers = {};
      f.querySelectorAll('[data-qkey]').forEach(inp => { answers[inp.getAttribute('data-qkey')] = inp.value.trim(); });
      const res = await apiCall('apply_role', 'POST', {
        role_slug: f.getAttribute('data-slug'),
        motivation_note: f.querySelector('[name="motivation_note"]').value.trim(),
        availability_note: f.querySelector('[name="availability_note"]').value.trim(),
        answers
      });
      alert(res.message || 'Submitted.');
      if (res.ok) await refreshPortal('#volunteer');
    });
  });
}
async function renderRoleWorkspace(slug) {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading role workspace…</p></section>`;
  const d = await apiCall('role_workspace', 'GET', null, 'role_slug=' + encodeURIComponent(slug) + '&mark_read=1');
  if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

  const ar = (JD.state.assigned_roles || []).find(x => x.role_slug === slug);
  if (ar && Number(ar.unread_messages) > 0) { ar.unread_messages = 0; renderSidebar(); }

  const msgs = (d.messages || []).length
    ? d.messages.map(m => `
        <div class="msg-item">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong>${esc(m.subject)}</strong>
            <small style="color:var(--muted)">${esc(m.sender_name)} · ${esc((m.created_at || '').slice(0, 16))}</small>
          </div>
          <p style="margin:8px 0 0;font-size:.92rem">${esc(m.body)}</p>
        </div>`).join('')
    : `<p style="color:var(--muted)">No messages in this role yet.</p>`;

  const peers = (d.peers || []).map(p => `<span class="pill">${esc(p.full_name)}${p.city ? ' (' + esc(p.city) + ')' : ''}</span>`).join(' ');

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Assigned Role Workspace</p>
      <h2>${esc(d.role.display_name)}</h2>
      <p style="color:var(--muted)">${esc(d.role.responsibilities)}</p>
      <div class="tag-row" style="margin-top:10px">${peers}</div>
    </section>
    <section class="panel-card">
      <h3 style="color:var(--purple);margin-bottom:12px">Role Messages &amp; Updates</h3>
      ${msgs}
      <form id="role-msg-form" class="jd-form" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
        <h4 style="margin:0;color:var(--purple-dark)">Post a message to this role</h4>
        <div class="field-group"><label>Subject *</label><input name="subject" required placeholder="Update or coordination topic"></div>
        <div class="field-group"><label>Message *</label><textarea name="body" required placeholder="Write message for fellow role members…"></textarea></div>
        <div><button type="submit" class="small-btn">Post Role Message →</button></div>
      </form>
    </section>`;

  document.getElementById('role-msg-form').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    fd.role_slug = slug;
    const res = await apiCall('post_role_message', 'POST', fd);
    if (res.ok) renderRoleWorkspace(slug); else alert(res.message || 'Error');
  });
}
