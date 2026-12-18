// portal_ops.js — Gatekeeper Queue, Dynamic Admin, Meetings, Accounting & Internal

async function renderGatekeeperView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading Gatekeeper applications…</p></section>`;
  const data = await apiCall('gatekeeper_queue');
  if (!data.ok) {
    root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(data.message || 'Access denied.')}</div></section>`;
    return;
  }

  const appsHtml = (data.applications || []).length
    ? data.applications.map(a => {
        const ansPairs = Object.entries(a.answers || {}).map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('');
        const isPend = a.status === 'pending';
        return `
        <article class="msg-item ${isPend ? 'unread' : ''}">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div><span class="pill">${esc(a.display_name)}</span> <span class="pill ${a.status === 'approved' ? 'pill-ok' : (isPend ? 'pill-warn' : 'pill-gold')}">${esc(a.status)}</span></div>
            <small style="color:var(--muted)">${esc((a.submitted_at || '').slice(0, 16))}</small>
          </div>
          <h3 style="margin:10px 0 4px;color:var(--purple-dark)">${esc(a.full_name || a.email)} ${a.age_years ? `(Age ${esc(a.age_years)})` : ''}</h3>
          <p style="margin:0 0 8px;font-size:.88rem;color:var(--muted)">
            City: <strong>${esc(a.city || '—')}</strong> · Profession: <strong>${esc(a.current_or_past_profession || '—')}</strong> ·
            Hours/wk: <strong>${esc(a.weekly_hours_available ?? '—')}</strong> ·
            Email: <strong>${esc(a.email)}</strong> · Phone: <strong>${esc(a.phone_e164)}</strong>
          </p>
          ${a.contribution_summary ? `<p style="margin:6px 0;font-size:.9rem"><em>“${esc(a.contribution_summary)}”</em></p>` : ''}
          ${a.motivation_note ? `<p style="margin:6px 0;font-size:.9rem"><strong>Role note:</strong> ${esc(a.motivation_note)}</p>` : ''}
          ${ansPairs ? `<ul style="margin:6px 0 10px;padding-left:20px;font-size:.88rem">${ansPairs}</ul>` : ''}
          ${isPend ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
              <input type="text" id="gkn-${esc(a.application_id)}" placeholder="Optional welcome or review note…" style="flex:1;min-width:200px;padding:8px 12px;border:1px solid #d5c2da;border-radius:8px">
              <button type="button" class="small-btn" onclick="decideApplication('${esc(a.application_id)}','approved')">Approve (Okay) ✓</button>
              <button type="button" class="small-btn secondary" onclick="decideApplication('${esc(a.application_id)}','needs_info')">Need Info</button>
              <button type="button" class="small-btn danger" onclick="decideApplication('${esc(a.application_id)}','declined')">Decline</button>
            </div>` : (a.gatekeeper_note ? `<p style="margin:6px 0 0;font-size:.85rem;color:var(--muted)">Decision note: ${esc(a.gatekeeper_note)}</p>` : '')}
        </article>`;
      }).join('')
    : `<p style="color:var(--muted)">No applications yet for your gated roles.</p>`;

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Role Gatekeeper Desk</p>
      <h2>Review &amp; Approve Role Requests</h2>
      <p style="color:var(--muted);font-size:.9rem">Roles you gatekeep: ${(data.gated_roles || []).map(g => `<span class="pill">${esc(g.display_name)} (${g.pending_count})</span>`).join(' ')}</p>
      <div style="margin-top:16px">${appsHtml}</div>
    </section>`;
}

async function decideApplication(appId, decision) {
  const noteEl = document.getElementById('gkn-' + appId);
  const res = await apiCall('gatekeeper_decide', 'POST', { application_id: appId, decision, note: noteEl ? noteEl.value.trim() : '' });
  alert(res.message || 'Updated.');
  await refreshPortal('#gatekeeper');
}
async function renderGatekeeperAdminView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading Dynamic Role &amp; Gatekeeper settings…</p></section>`;
  const d = await apiCall('admin_gatekeepers_list');
  if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

  const roleOpts = (d.roles || []).map(r => `<option value="${r.role_id}">${esc(r.display_name)}</option>`).join('');
  const memOpts = (d.members || []).map(m => `<option value="${esc(m.user_id)}">${esc(m.full_name)} (${esc(m.email)})</option>`).join('');
  const rows = (d.mappings || []).map(m => `
    <div class="msg-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><strong>${esc(m.target_name)}</strong> ← Gatekeeper: <span class="pill">${esc(m.gk_user_name ? m.gk_user_name + ' (' + m.gk_user_email + ')' : 'Role: ' + m.gk_role_name)}</span> <small style="color:var(--muted)">[${esc(m.scope_note)}]</small></div>
      <button type="button" class="small-btn danger" onclick="removeGkMap(${m.gatekeeper_map_id})">Remove</button>
    </div>`).join('');

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Dynamic Administrator Control</p>
      <h2>Assign Gatekeepers &amp; Direct Roles</h2>
      <form id="gk-assign-form" class="jd-form" style="margin-bottom:24px">
        <div class="form-row-2">
          <div class="field-group"><label>Target Role *</label><select name="target_role_id" required>${roleOpts}</select></div>
          <div class="field-group"><label>Gatekeeper Member (Specific Person)</label><select name="gatekeeper_user_id"><option value="">— Or select Gatekeeper Role below —</option>${memOpts}</select></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Or Gatekeeper Role</label><select name="gatekeeper_role_id"><option value="">— Optional if person chosen —</option>${roleOpts}</select></div>
          <div class="field-group"><label>Scope Note</label><input name="scope_note" value="All India"></div>
        </div>
        <label class="check-row"><input type="checkbox" name="direct_grant_role" value="1"><span>Also directly grant the Target Role to the selected Member immediately</span></label>
        <div><button type="submit" class="button button-gold">Save Assignment →</button></div>
      </form>
      <h3 style="color:var(--purple)">Active Gatekeeper Mappings</h3>
      ${rows}
    </section>`;

  document.getElementById('gk-assign-form').addEventListener('submit', async e => {
    e.preventDefault();
    const res = await apiCall('admin_gatekeeper_assign', 'POST', Object.fromEntries(new FormData(e.target).entries()));
    alert(res.message || 'Saved.');
    if (res.ok) renderGatekeeperAdminView();
  });
}

async function removeGkMap(id) {
  await apiCall('admin_gatekeeper_remove', 'POST', { gatekeeper_map_id: id });
  renderGatekeeperAdminView();
}
async function renderMeetingsView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading Common Areas &amp; Meetings…</p></section>`;
  const d = await apiCall('meetings_list');
  if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

  const pendHtml = (d.pending_entry_requests || []).length ? `
    <section class="panel-card">
      <h3 style="color:var(--magenta);margin-bottom:8px">Meeting Gatekeeper Queue (${d.pending_entry_requests.length})</h3>
      ${d.pending_entry_requests.map(p => `
        <div class="msg-item unread" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div><strong>${esc(p.full_name || 'Member')}</strong> (${esc(p.city || '—')}, ${esc(p.current_or_past_profession || '—')}) requested entry to <strong>${esc(p.meeting_title)}</strong>${p.request_note ? `<br><small>Note: ${esc(p.request_note)}</small>` : ''}</div>
          <div style="display:flex;gap:8px">
            <button type="button" class="small-btn" onclick="decideMeetingEntry('${esc(p.participant_id)}','approved')">Admit ✓</button>
            <button type="button" class="small-btn danger" onclick="decideMeetingEntry('${esc(p.participant_id)}','declined')">Decline</button>
          </div>
        </div>`).join('')}
    </section>` : '';

  const mtgsHtml = (d.meetings || []).length ? d.meetings.map(m => {
    let joinBlock = '';
    if (!m.is_locked_behind_gatekeeper) {
      joinBlock = `<div class="info-pill-box">
        <strong style="color:#145a2c">✓ Access Approved</strong>
        ${m.external_join_url ? `<div>Online Link: <a href="${esc(m.external_join_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--magenta);font-weight:700">${esc(m.external_join_url)}</a></div>` : ''}
        ${m.physical_location ? `<div>Venue: <strong>${esc(m.physical_location)}</strong></div>` : ''}
        ${m.platform_mode === 'jodidaar_app' ? `<div>Platform: <strong>Jodidaar App Room (Planned)</strong></div>` : ''}
      </div>`;
    } else if (m.my_gatekeeper_status === 'pending_gatekeeper') {
      joinBlock = `<span class="pill pill-gold">⏳ Entry requested — awaiting Meeting Gatekeeper</span>`;
    } else {
      joinBlock = `<button type="button" class="small-btn" onclick="requestMeetingJoin('${esc(m.meeting_id)}')">Request Link / Entry via Gatekeeper →</button>`;
    }
    return `
      <article class="item-card">
        <div class="tag-row">
          <span class="pill">${m.meeting_type === 'one_to_one' ? '1-to-1 Meeting' : 'Group Meeting'}</span>
          <span class="pill">${esc(m.platform_mode)}</span>
          ${m.common_area_title ? `<span class="pill pill-gold">${esc(m.common_area_title)}</span>` : '<span class="pill">Direct Invite</span>'}
        </div>
        <h3 style="margin:0;color:var(--purple-dark)">${esc(m.title)}</h3>
        <small style="color:var(--muted)">When: <strong>${esc((m.scheduled_start || '').slice(0, 16))}</strong> · Host: ${esc(m.organizer_name)}${m.location_public_hint ? ' · Area: ' + esc(m.location_public_hint) : ''}</small>
        ${m.description ? `<p style="margin:0;font-size:.89rem;color:var(--muted)">${esc(m.description)}</p>` : ''}
        ${joinBlock}
      </article>`;
  }).join('') : `<p style="color:var(--muted)">No upcoming meetings scheduled yet.</p>`;

  const createCard = buildMeetingCreateCard(d);
  root.innerHTML = `${pendHtml}<section class="panel-card"><p class="section-kicker" style="margin-bottom:6px">Common Areas &amp; Meetings</p><h2>1-to-1 &amp; Group Meetings</h2><p style="color:var(--muted);font-size:.9rem">Join community meetings posted in Common Areas (gated by Meeting Gatekeepers) or view your direct invitations.</p><div class="cards-grid">${mtgsHtml}</div></section>${createCard}`;
  bindMeetingCreateForm();
}
function buildMeetingCreateCard(d) {
  if (!JD.state.capabilities.can_host_mtg) return '';
  const areaOpts = (d.common_areas || []).map(a => `<option value="${a.area_id}">${esc(a.title)}</option>`).join('');
  const memOpts = (d.members || []).map(m => `<option value="${esc(m.user_id)}">${esc(m.full_name)}${m.city ? ' (' + esc(m.city) + ')' : ''}</option>`).join('');
  return `
    <section class="panel-card">
      <h3 style="color:var(--purple);margin-bottom:8px">Schedule a 1-to-1 or Group Meeting</h3>
      <form id="mtg-create-form" class="jd-form">
        <div class="form-row-2">
          <div class="field-group"><label>Meeting Type</label><select name="meeting_type"><option value="group">Group Meeting / Event</option><option value="one_to_one">1-to-1 Meeting</option></select></div>
          <div class="field-group"><label>Platform / Venue</label><select name="platform_mode"><option value="zoom_external">Zoom / Video Link</option><option value="physical_venue">Physical Location</option><option value="hybrid">Hybrid</option><option value="jodidaar_app">Jodidaar App Room (Planned)</option></select></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Access Mode</label><select name="access_mode"><option value="common_area_gated">Common Area Gated Link (Gatekeeper approves)</option><option value="direct_invite">Direct Invite Only</option><option value="common_area_open">Open Link in Common Area</option></select></div>
          <div class="field-group"><label>Common Area</label><select name="common_area_id">${areaOpts}</select></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Title *</label><input name="title" required></div>
          <div class="field-group"><label>Scheduled Start *</label><input name="scheduled_start" type="datetime-local" required></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Zoom / Join URL (shown after approval)</label><input name="external_join_url" type="url" placeholder="https://zoom.us/j/..."></div>
          <div class="field-group"><label>Physical Venue Address</label><input name="physical_location"></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Public Hint</label><input name="location_public_hint" placeholder="e.g. Online Zoom / Local Park"></div>
          <div class="field-group"><label>Direct Invite Member</label><select name="direct_user"><option value="">— Optional —</option>${memOpts}</select></div>
        </div>
        <div class="field-group"><label>Agenda / Description</label><textarea name="description"></textarea></div>
        <div><button type="submit" class="button button-gold">Create Meeting →</button></div>
      </form>
    </section>`;
}

function bindMeetingCreateForm() {
  const cf = document.getElementById('mtg-create-form');
  if (!cf) return;
  cf.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(cf).entries());
    fd.invite_user_ids = fd.direct_user ? [fd.direct_user] : [];
    const res = await apiCall('meeting_create', 'POST', fd);
    alert(res.message || 'Created.');
    if (res.ok) await refreshPortal('#meetings');
  });
}

async function requestMeetingJoin(mid) {
  const note = prompt('Optional note for the Meeting Gatekeeper:', '') ?? '';
  const res = await apiCall('meeting_request_join', 'POST', { meeting_id: mid, request_note: note });
  alert(res.message || 'Requested.');
  renderMeetingsView();
}

async function decideMeetingEntry(pid, dec) {
  const res = await apiCall('meeting_gatekeeper_decide', 'POST', { participant_id: pid, decision: dec });
  alert(res.message || 'Updated.');
  await refreshPortal('#meetings');
}
async function renderAccountingView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading Accounting &amp; Payment Authorizations…</p></section>`;
  const d = await apiCall('accounting_list');
  if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

  const vHtml = (d.vouchers || []).length ? d.vouchers.map(v => `
    <div class="msg-item ${v.status === 'pending_authorization' ? 'unread' : ''}">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div><strong>${esc(v.voucher_no)}</strong> · <span class="pill">${esc(v.entry_type)}</span> · <span class="pill">${esc(v.category)}</span></div>
        <span class="pill ${v.status === 'authorized' || v.status === 'paid_settled' ? 'pill-ok' : (v.status === 'pending_authorization' ? 'pill-warn' : 'pill-gold')}">${esc(v.status)}</span>
      </div>
      <div style="margin-top:8px;font-size:1.02rem"><strong>₹${esc(v.amount_inr)}</strong> — ${esc(v.payee_or_payer)}</div>
      <p style="margin:4px 0;font-size:.89rem;color:var(--muted)">${esc(v.description)} ${v.supporting_ref ? '· Ref: ' + esc(v.supporting_ref) : ''} · Prepared by: ${esc(v.created_by_name)}</p>
      ${d.can_authorize && v.status === 'pending_authorization' ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="small-btn" onclick="decideVoucher('${esc(v.voucher_id)}','authorized')">Authorize Payment ✓</button>
          <button type="button" class="small-btn secondary" onclick="decideVoucher('${esc(v.voucher_id)}','paid_settled')">Authorize &amp; Mark Paid</button>
          <button type="button" class="small-btn danger" onclick="decideVoucher('${esc(v.voucher_id)}','rejected')">Reject</button>
        </div>` : ''}
    </div>`).join('') : `<p style="color:var(--muted)">No accounting vouchers recorded yet.</p>`;

  const createHtml = d.can_create ? `
    <section class="panel-card">
      <h3 style="color:var(--purple);margin-bottom:8px">Record Payment Request / Voucher</h3>
      <form id="vch-form" class="jd-form">
        <div class="form-row-2">
          <div class="field-group"><label>Entry Type</label><select name="entry_type"><option value="payment_request">Payment Request (Needs Authorization)</option><option value="expense_record">Expense Reimbursement</option><option value="receipt_record">Receipt / Inflow Record</option></select></div>
          <div class="field-group"><label>Category</label><select name="category"><option value="operations">Operations</option><option value="community_event">Community Event</option><option value="volunteer_stipend">Stipend</option><option value="technology">Technology</option><option value="statutory_admin">Statutory / Admin</option></select></div>
        </div>
        <div class="form-row-2">
          <div class="field-group"><label>Payee / Payer Name *</label><input name="payee_or_payer" required></div>
          <div class="field-group"><label>Amount (INR) *</label><input name="amount_inr" type="number" step="0.01" min="1" required></div>
        </div>
        <div class="field-group"><label>Supporting Bill / Invoice Reference</label><input name="supporting_ref" placeholder="Invoice # or document ref"></div>
        <div class="field-group"><label>Purpose / Description *</label><textarea name="description" required></textarea></div>
        <div><button type="submit" class="button button-gold">Submit Voucher →</button></div>
      </form>
    </section>` : '';

  root.innerHTML = `<section class="panel-card"><p class="section-kicker" style="margin-bottom:6px">Accounting &amp; Payment Authorization</p><h2>Financial Vouchers &amp; Maker–Checker Queue</h2>${vHtml}</section>${createHtml}`;
  const vf = document.getElementById('vch-form');
  if (vf) vf.addEventListener('submit', async e => {
    e.preventDefault();
    const res = await apiCall('voucher_create', 'POST', Object.fromEntries(new FormData(vf).entries()));
    alert(res.message || 'Saved.');
    if (res.ok) await refreshPortal('#accounting');
  });
}

async function decideVoucher(vid, dec) {
  const note = prompt('Optional authorization note / bank UTR reference:', '') ?? '';
  const res = await apiCall('voucher_decide', 'POST', { voucher_id: vid, decision: dec, authorization_note: note, payment_reference: dec === 'paid_settled' ? note : '' });
  alert(res.message || 'Updated.');
  await refreshPortal('#accounting');
}

async function renderInternalView() {
    const root = document.getElementById('portal-content');
    root.innerHTML = `<section class="panel-card"><p>Loading Internal Briefings…</p></section>`;
    const d = await apiCall('internal_briefings');
    if (!d.ok) { root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message)}</div></section>`; return; }

    const items = (d.briefings || []).map(b => `
      <article class="panel-card">
        <span class="pill pill-warn">Internal Only · Confidential</span>
        <h2 style="margin-top:10px">${esc(b.title)}</h2>
        <p style="color:var(--muted)"><strong>${esc(b.summary)}</strong></p>
        <div style="white-space:pre-wrap;line-height:1.7;border-top:1px solid var(--line);padding-top:14px">${esc(b.body_markdown)}</div>
      </article>`).join('');
    root.innerHTML = items || `<section class="panel-card"><p>No internal briefings found.</p></section>`;
}

// renderSuggestionsView — review website improvement / include-exclude suggestions
async function renderSuggestionsView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading website suggestions…</p></section>`;
  const d = await apiCall('list_suggestions', 'GET', null, 'status=all');
  if (!d.ok) {
    root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message || 'Access denied.')}</div></section>`;
    return;
  }
  const counts = {};
  (d.counts || []).forEach(c => { counts[c.status] = c.count; });

  const rows = (d.suggestions || []).length
    ? d.suggestions.map(s => {
        const isNew = s.status === 'new';
        const opts = ['new', 'reviewed', 'planned', 'implemented', 'archived']
          .map(v => `<option value="${v}" ${s.status === v ? 'selected' : ''}>${v}</option>`).join('');
        return `
          <article class="suggestion-item ${isNew ? 'is-new' : ''}">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div>
                <span class="pill">${esc(s.suggestion_type)}</span>
                <span class="pill ${isNew ? 'pill-warn' : 'pill-ok'}">${esc(s.status)}</span>
              </div>
              <small style="color:var(--muted)">${esc((s.created_at || '').slice(0, 16))}</small>
            </div>
            <div style="margin-top:8px;font-size:.84rem;color:var(--muted)">
              Page: <strong>${esc(s.page_context)}</strong> · From: <strong>${esc(s.submitter)}</strong>
            </div>
            <p style="margin:10px 0;font-size:.94rem;white-space:pre-wrap">${esc(s.suggestion_text)}</p>
            ${s.admin_note ? `<p style="margin:6px 0;font-size:.85rem;color:var(--muted)"><em>Admin note:</em> ${esc(s.admin_note)}</p>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
              <select id="sg-st-${esc(s.suggestion_id)}" style="padding:8px 10px;border:1px solid #d5c2da;border-radius:8px">${opts}</select>
              <input id="sg-note-${esc(s.suggestion_id)}" placeholder="Optional internal note…" style="flex:1;min-width:180px;padding:8px 10px;border:1px solid #d5c2da;border-radius:8px">
              <button type="button" class="small-btn" onclick="decideSuggestion('${esc(s.suggestion_id)}')">Save update</button>
            </div>
          </article>`;
      }).join('')
    : `<p style="color:var(--muted)">No suggestions have been submitted yet.</p>`;

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Operations · Member &amp; Visitor Feedback</p>
      <h2>Website Suggestions &amp; Function Requests</h2>
      <p style="color:var(--muted);font-size:.9rem">Every suggestion submitted from any page of jodidaar.in appears here.
        New: <strong>${counts.new || 0}</strong> · Reviewed: <strong>${counts.reviewed || 0}</strong> ·
        Planned: <strong>${counts.planned || 0}</strong> · Implemented: <strong>${counts.implemented || 0}</strong> ·
        Archived: <strong>${counts.archived || 0}</strong></p>
      <div style="margin-top:14px">${rows}</div>
    </section>`;
}

async function decideSuggestion(sid) {
  const sel = document.getElementById('sg-st-' + sid);
  const note = document.getElementById('sg-note-' + sid);
  const res = await apiCall('decide_suggestion', 'POST', {
    suggestion_id: sid,
    status: sel ? sel.value : 'reviewed',
    admin_note: note ? note.value.trim() : ''
  });
  alert(res.message || 'Updated.');
  if (res.ok) await refreshPortal('#suggestions');
}
