# ro.gogie.com — project log

This file is our **single place** for **decisions**, **next steps**, and **how we work**. Update it as plans change. It is not published on the live site unless you copy it into the web root.

---

## What we are building

- **Company focus:** Electronic modules plus **first-class Zephyr RTOS sample code** (fully functional, production-minded, not throwaway snippets).
- **Content shape:** Roughly **10–15 modules** in the first investor-facing phase, with about **three complete Zephyr samples per module** (multiple use cases per product).
- **Audience:** Investors first (clarity, polish, credibility); later, customers and learners.
- **Hosting today:** Site is served from our stack; **ro.gogie.com** reaches the internet via our **reverse VPN**. Low traffic expected initially.
- **Hosting later:** Move the same **static build** to cloud / CDN when scale demands it—no need to change the core site architecture if we stay static-first.

---

## Decisions we have taken

| Date (approx.) | Decision | Rationale |
|----------------|----------|-----------|
| 2026-05 | **Stack:** Astro + **Starlight**, TypeScript (strict), **static** output | Modern, fast, excellent for mixed **marketing + technical docs**; minimal JS shipped to visitors; easy to host on a Pi or in the cloud. |
| 2026-05 | **Develop on laptop**, deploy built files to the Pi | Faster `npm install` / builds than on Raspberry Pi 400; Pi serves **`dist/`** only (Caddy/nginx)—no need for Node on the Pi unless we choose to build there. |
| 2026-05 | **New site** lives in a **`site/`** folder (Astro project); **`public_html/`** stays until we switch the web root | Avoids breaking the current PHP test page until we intentionally replace it. |
| 2026-05 | **Zephyr sources of truth:** real **Git repos** (tags/releases); website **explains and links**, does not replace the repo | Buyers and reviewers can verify quality; samples stay buildable with west/Zephyr workflows. |
| 2026-05 | **Content format:** MDX / Starlight docs + structured data (YAML/JSON later) for modules, SKUs, matrices | Scales to many modules and samples without duplicating navigation by hand everywhere. |

*Add new rows as you lock more choices (CMS, analytics, TLS termination, etc.).*

---

## Repository layout (target)

```text
ro.gogie.com/
├── PROJECT.md              ← this file (planning & decisions)
├── public_html/            ← current web root (PHP test page, etc.)
└── site/                   ← Astro + Starlight project (after you scaffold on the laptop)
    ├── src/
    ├── astro.config.mjs
    └── dist/               ← after `npm run build` — deploy this to public_html (or rsync contents)
```

**Laptop path (your machine):** `C:\zephyrproject\ro.gogie.com` — same structure once synced with Git or file copy.

---

## Steps to take (checklist)

Use this as a living checklist. Tick items as you complete them.

### Phase 0 — Tooling

- [ ] Install **Node.js 20 LTS** on the laptop.
- [ ] In repo root, create Starlight project:  
  `npm create astro@latest site -- --template starlight --install --typescript strict --git false --yes`
- [ ] Run `npm run dev` in `site/` and confirm the starter loads.
- [ ] Run `npm run build` and confirm `site/dist/` is generated.

### Phase 1 — Deploy to Pi / ro.gogie.com

- [ ] Copy **`site/dist/*`** into the server directory that backs **ro.gogie.com** (e.g. `public_html/`), or adjust the vhost root to point at `dist`.
- [ ] Confirm **HTTPS** behaviour end-to-end (termination at VPN edge vs on box—avoid duplicate cert confusion).
- [ ] Remove or archive old `index.php` when the new home page replaces it.

### Phase 2 — Investor narrative & structure

- [ ] Define **Starlight sidebar**: e.g. Home → Company → Modules → (per module) Overview, specs, **Sample 1 / 2 / 3** with links to repos.
- [ ] Add placeholder pages for **10–15 modules** (titles + one paragraph each).
- [ ] Add **three sample stubs per module** (what the sample does, board, Zephyr version, link to Git).

### Phase 3 — Real content & samples

- [ ] Publish **real Zephyr apps** in Git (one repo per sample or a mono-repo with tags—decide and record in *Decisions* above).
- [ ] Replace stubs with real prose, diagrams, and **compatibility tables** where useful.
- [ ] Optional: CI to verify samples build (later).

### Phase 4 — Scale-out

- [ ] Point DNS / VPN target at **cloud static host** if needed.
- [ ] Add auth / gated downloads only when the business requires it.

---

## How we work (short)

1. **Plan and decisions** go in **this file** first, then we implement.
2. **Website content** lives in the **Starlight / Astro** tree under `site/`.
3. **Firmware and Zephyr code** live in **Git**; the site only describes and links.
4. **Ship static files** to the Pi after every meaningful content change: `npm run build` → sync `dist/`.

---

## Open questions / notes

*Use this as a scratchpad.*

- Where exactly does **TLS** terminate for ro.gogie.com (VPN vs Pi)?
- Do we want a **headless CMS** later for non-developer edits, or stay Git-only for v1?
- Branding: final name, logo, legal footer (company registration details).

---

## Change log (optional)

| Date | Author | Note |
|------|--------|------|
| 2026-05-04 | — | Created `PROJECT.md` with initial decisions and checklist. |
