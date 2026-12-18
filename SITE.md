# jodidaar.in — Public Website & Role-Driven Member Portal

Last updated: 2026-12-18 (IST)

## 1. Overview
- **Production URL:** `https://jodidaar.in/` — served via GitHub Pages from `/docs` on branch `main` with HTTPS enforced.
- **API Gateway:** `https://api01.gogie.com/api.php` (shared backend for the website and upcoming Android & iOS Apps).

## 2. Pages (`docs/` and `public_html/`)
- `index.html`, `style.css` — All-India public landing page preserving statutory disclosures (`CIN U88900UP2025NPL229680`, Section 8 Licence `171791`, `12A & 80G`), `chief@jodidaar.in`, and mandatory **Former name: Bircom Search and Rescue Foundation** disclosures, with automatic persistent-cookie redirect to `portal.html` for signed-in members.
- `verify.html` — Email and phone number confirmation flow.
- `portal.html`, `portal.css`, `portal_core.js`, `portal_views.js`, `portal_ops.js` — Role-driven Member Portal (Sign In / Register, onboarding profile, multi-role volunteering, Gatekeeper approvals, role message badges, 1-to-1 & group meetings, and accounting authorizations).
- `CNAME` — `jodidaar.in`

