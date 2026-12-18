// renderDonationsView — Section 80G donation verification, reconciliation, approval & receipts
async function renderDonationsView() {
  const root = document.getElementById('portal-content');
  root.innerHTML = `<section class="panel-card"><p>Loading donations…</p></section>`;
  const d = await apiCall('donation_queue', 'GET', null, 'status=all');
  if (!d.ok) {
    root.innerHTML = `<section class="panel-card"><div class="alert-box alert-error">${esc(d.message || 'Access denied.')}</div></section>`;
    return;
  }
  const counts = {};
  (d.counts || []).forEach(c => { counts[c.status] = c.count; });

  function actions(v) {
    const b = [];
    if (v.status === 'payment_reported') {
      b.push(`<button type="button" class="small-btn" onclick="donationAction('${esc(v.intent_id)}','verify','approved')">Verify payment ✓</button>`);
      b.push(`<button type="button" class="small-btn danger" onclick="donationAction('${esc(v.intent_id)}','verify','rejected')">Reject</button>`);
    }
    if (v.status === 'payment_confirmed') {
      b.push(`<button type="button" class="small-btn" onclick="donationReconcile('${esc(v.intent_id)}','${esc(v.bank_utr || '')}')">Reconcile with bank ✓</button>`);
    }
    if (v.status === 'reconciled') {
      b.push(`<button type="button" class="small-btn secondary" onclick="donationAction('${esc(v.intent_id)}','approve','approved','compliance_80g')">80G compliance ✓</button>`);
    }
    if (v.status === 'reconciled' || v.status === 'payment_confirmed') {
      b.push(`<button type="button" class="small-btn" onclick="donationAction('${esc(v.intent_id)}','approve','approved','final_authorisation')">Final authorise ✓</button>`);
    }
    if (v.status === 'approved') {
      b.push(`<button type="button" class="small-btn" onclick="donationIssue('${esc(v.intent_id)}')">Issue 80G receipt →</button>`);
    }
    return b.join(' ');
  }

  const rows = (d.donations || []).length ? d.donations.map(v => `
    <article class="suggestion-item ${v.status === 'payment_reported' ? 'is-new' : ''}">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div><strong>${esc(v.reference)}</strong> · <span class="pill">${esc(v.status)}</span>
          ${v.receipt_no ? `<span class="pill pill-ok">Receipt ${esc(v.receipt_no)}</span>` : ''}</div>
        <small style="color:var(--muted)">${esc((v.created_at || '').slice(0, 16))}</small>
      </div>
      <div style="margin-top:8px;font-size:1.02rem"><strong>₹${esc(v.amount_inr)}</strong> — ${esc(v.donor_name)} (PAN ${esc(v.pan_masked)})</div>
      <div style="font-size:.85rem;color:var(--muted);margin-top:4px">
        ${esc(v.city)}, ${esc(v.state_region)} ${esc(v.pincode)} · ${esc(v.email)}${v.phone ? ' · ' + esc(v.phone) : ''}<br>
        UTR: <strong>${esc(v.bank_utr || 'not reported')}</strong>${v.bank_transfer_date ? ' · ' + esc(v.bank_transfer_date) : ''}
        ${v.bank_note ? ' · ' + esc(v.bank_note) : ''}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${actions(v)}</div>
    </article>`).join('')
    : `<p style="color:var(--muted)">No donations recorded yet.</p>`;

  root.innerHTML = `
    <section class="panel-card">
      <p class="section-kicker" style="margin-bottom:6px">Operations · Section 80G</p>
      <h2>Donations &amp; 80G Receipts</h2>
      <p style="color:var(--muted);font-size:.9rem">Donor details are shown with PAN masked. Verify against the donation site, reconcile with the bank statement, approve, then issue the receipt.
        Received: <strong>${counts.receipt_issued || 0}</strong> receipts · Reported: <strong>${counts.payment_reported || 0}</strong> ·
        Confirmed: <strong>${counts.payment_confirmed || 0}</strong> · Reconciled: <strong>${counts.reconciled || 0}</strong> ·
        Approved: <strong>${counts.approved || 0}</strong> · Failed/abandoned: <strong>${(counts.failed || 0) + (counts.abandoned || 0)}</strong></p>
      <div style="margin-top:14px">${rows}</div>
    </section>`;
}

async function donationAction(intentId, action, decision, stage) {
  const note = prompt('Optional note for the record:', '') ?? '';
  const body = { intent_id: intentId, decision, note };
  if (stage) body.stage = stage;
  const res = await apiCall('donation_' + action, 'POST', body);
  alert(res.message || 'Updated.');
  if (res.ok) await refreshPortal('#donations');
}

async function donationReconcile(intentId, utr) {
  const ref = prompt('Bank reference (UTR) as shown in the statement:', utr || '') ?? '';
  if (!ref) return;
  const date = prompt('Bank credit date (YYYY-MM-DD):', new Date().toISOString().slice(0, 10)) ?? '';
  if (!date) return;
  const res = await apiCall('donation_reconcile', 'POST', {
    intent_id: intentId, bank_reference: ref, credit_date: date, note: 'Reconciled from portal'
  });
  alert(res.message || 'Updated.');
  if (res.ok) await refreshPortal('#donations');
}

async function donationIssue(intentId) {
  if (!confirm('Issue the Section 80G receipt for this donation?')) return;
  const res = await apiCall('donation_issue_receipt', 'POST', { intent_id: intentId });
  alert(res.message || 'Issued.');
  if (res.ok && res.receipt_url) window.open(res.receipt_url, '_blank');
  if (res.ok) await refreshPortal('#donations');
}
