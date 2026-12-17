# ro.gogie.com — site policy

**What this file is:** The human-readable **policy for the whole public website**. It says **what pages exist**, **what each one is for**, and **how we work**. We write here first, then we build the pages to match.

**Where it lives:** Site folder root (`/var/www/ro.gogie.com/SITE_POLICY.md`). It is **not** inside `public_html/`, so visitors **cannot** open it in a browser.

**How we use it:** When we add or change a public page, we **update this file** (and, for a complex page, a **page-specific policy**). Then we implement the HTML/PHP/JS. If the live site and this file disagree, **this file is the intent** until we change it.

---

## 1. What this site is

**ro.gogie.com** is a small public site on this Raspberry Pi, reached over our reverse VPN with Apache (HTTPS).

It is **not** the Goji-B company / investor product site. Older notes (`PROJECT.md`, `goji_b_plan.md`) describe that other project (Astro, Starlight, modules). Those files stay as history. **For this live site, this policy is the source of truth.**

---

## 2. How we work

1. **Write the policy in Markdown** in plain language (this file, plus a dedicated file per non-trivial page).
2. **Build the web page** so it matches the policy.
3. **Keep policy files out of `public_html/`** unless we deliberately decide to publish them.
4. **Keep public pages simple.** Prefer one clear job per page.
5. **Page-specific policies** go next to this file, named after the page, for example `MQTTDISPLAY_POLICY.md` for the MQTT display page. That file will hold layout, data, and MQTT details. This site policy only records **that the page exists and what it is for**.

---

## 3. Public pages

Apache serves files from **`public_html/`**. These are the **only** public pages we intend:

| Page | File | URL | Job |
|------|------|-----|-----|
| **Home** | `public_html/index.php` | `https://ro.gogie.com/` | **Tic-tac-toe game** — two players, same device, pass and play. |
| **MQTT display** | `public_html/mqttdisplay.php` | `https://ro.gogie.com/mqttdisplay.php` | **Current IoT state per device**, read from **InfluxDB on this Pi**, refreshed **every 20 seconds**. MQTT is how devices send; Influx is what the page reads. |

No other public marketing pages, docs site, or CMS for now.

`public_html/info.php` and `public_html/index-old.html` are leftovers. Do not treat them as part of the public product. We may remove them later.

---

## 4. Home page (tic-tac-toe)

- The home page **is the game**. That is the main content, not a landing page that hides the game.
- Two players share one browser: **X** and **O**, taking turns on the same board.
- Include a **new game** control.
- Include **simple navigation** to the MQTT display page so both public pages are reachable.
- Keep the existing look unless we change it on purpose (dark background, green / purple accents).

---

## 5. MQTT display page (site-level only)

This is the **other** public page.

**Purpose:** Show **current state per IoT device**. Devices publish to MQTT on this Pi; data is stored in **InfluxDB**; this page **reads InfluxDB** and redraws **every 20 seconds**. Each device shows **when its last data was received**.

**Details:** **`MQTTDISPLAY_POLICY.md`** (layout, 20-second refresh, phone vs laptop, Influx fields).

Until the page is built from that file, the live MQTT display may stay a **short placeholder**.

**On this machine:** Mosquitto (MQTT **1883**) and InfluxDB 1.8 (**8086**, database `sensor_data`). The display talks to **Influx**, not to MQTT in the browser.

---

## 6. What is not public

These stay in the site folder, **outside** `public_html/`:

- `SITE_POLICY.md` (this file)
- `MQTTDISPLAY_POLICY.md` (when created)
- `PROJECT.md`, `goji_b_plan.md` (older company-site notes)

---

## 7. Shared rules for public pages

- Same **site name** in the header: **ro.gogie.com**.
- Same **navigation** on every public page: **Home** and **MQTT display**.
- Same **visual family** as the home page unless a page policy says otherwise.
- Do not put passwords, private keys, or internal policy text on public pages.
- PHP is fine for these pages (Apache already uses `index.php`).

---

## 8. Folder layout

```text
/var/www/ro.gogie.com/          (also /home/pi55/ro.gogie.com)
├── SITE_POLICY.md              ← this file — whole-site policy
├── MQTTDISPLAY_POLICY.md       ← MQTT display page policy + Influx field list
├── PROJECT.md                  ← older planning (not this site’s public map)
├── goji_b_plan.md              ← older Goji-B company plan
└── public_html/                ← Apache DocumentRoot (public)
    ├── index.php               ← home: tic-tac-toe
    └── mqttdisplay.php         ← MQTT current-state display
```

---

## 9. Decisions

| Date | Decision |
|------|----------|
| 2026-10-23 | **ro.gogie.com** public site has **two pages**: home = **tic-tac-toe**; **mqttdisplay** = **current IoT / MQTT state**. |
| 2026-10-23 | **Site policy** lives in **`SITE_POLICY.md`**. Detailed MQTT UI and data rules go in **`MQTTDISPLAY_POLICY.md`**, then we build that page. |
| 2026-10-23 | We write **human-readable Markdown first**, then implement the matching web page. |
| 2026-10-23 | Policy Markdown is **not** served to the web. |
| 2026-10-23 | MQTT display **reads InfluxDB** on pi55, **per device**, refresh **20 seconds**, last-updated time on each card. |

---

## 10. Next step

1. Build **`public_html/mqttdisplay.php`** from **`MQTTDISPLAY_POLICY.md`** (Influx last-point per device, 20 s refresh, mobile full-width / laptop grid).
2. Keep **home** as the tic-tac-toe game, with a link to MQTT display.
