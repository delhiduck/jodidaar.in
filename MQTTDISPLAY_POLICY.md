# MQTT display page — policy

**What this file is:** Human-readable rules for **`public_html/mqttdisplay.php`**. We write this first, then build the page to match.

**Site context:** See `SITE_POLICY.md`. This file owns **how the MQTT display works**. The site policy only says the page exists.

**Public URL:** `https://ro.gogie.com/mqttdisplay.php`

This file is **not** inside `public_html/`. Visitors must not see it.

---

## 1. Purpose

The MQTT display is a **current-state board** for IoT devices that send data into this Pi.

Devices publish to the **MQTT broker** on this machine. That traffic is stored in **InfluxDB on the same Pi (pi55)**. This page **reads InfluxDB**, not the MQTT socket directly. MQTT is the incoming path; InfluxDB is what we query for display.

Show **every IoT device we have data for**, grouped **per device**. Show the **latest values**, not a long history chart (unless we add charts later in this file).

---

## 2. Data source

| Item | Decision |
|------|----------|
| **Read from** | **InfluxDB 1.8** on this Pi |
| **Where** | Docker container `influxdb`, HTTP **8086** on localhost (`http://127.0.0.1:8086`) |
| **Why not MQTT in the browser** | The stored “what is true now” already lives in InfluxDB. Refreshing from the database is simpler for PHP, and matches data already used by Grafana / Node-RED. |
| **Auth** | IOTstack currently has **HTTP auth disabled** on this Influx instance. Do **not** put usernames or passwords on the public page. If we turn auth on later, credentials stay in a **server-side** config **outside** `public_html/`. |

The page is a **server-side reader**. PHP (or a small backend next to it) queries Influx; the browser shows the result. The browser does **not** talk to MQTT or Influx directly.

---

## 3. Update behaviour

- The display is **constantly updated**.
- **Refresh interval: every 20 seconds.**
- Each **device card** uses the same 20-second cycle (one poll, then redraw all devices).
- **Last updated time** is shown **on each device**, from the **timestamp of the latest Influx point** for that device (when that device last wrote data), **not** only “when this web page last refreshed.”
- Also acceptable: a small site-wide “page refreshed at …” time, in addition to per-device last-seen.

If a device has **no new points**, keep showing its last known values and the **old last-updated time**, so a stalled device is obvious.

---

## 4. Layout: one block per IoT device

- **One card / panel per device.**
- Inside the card: device identity, **last updated** time, then **all current fields** for that device.
- Do **not** mix several devices into one anonymous table as the primary view.
- Unknown or new devices that appear in Influx should **show up automatically** when we can identify them (tag, measurement, or host name). Do not hard-code a closed list if the database already names devices.

**Last updated time (required on every device card):**

- Use a timezone people here understand (document the choice when we implement; default **local Pi time** or **IST** — pick one and keep it consistent).
- Show both a **readable clock** (date + time) and, if useful, **how long ago** (e.g. “32 seconds ago”).

---

## 5. Phone vs laptop

The page must be **iPhone / smartphone friendly**.

| Screen | Layout |
|--------|--------|
| **Phone / narrow** | **Full page width.** One device card **stacked under the next**. Cards use (almost) the whole width. Comfortable tap targets. No sideways scrolling if we can avoid it. |
| **Laptop / wide** | **Different layout.** Several device cards in a **row / grid** (for example two or three columns), still readable, not stretched into one giant column. |

Use CSS (for example a breakpoint around tablet width) so the **same page** adapts. Do not maintain two separate sites.

Keep the same visual family as the home page (dark background, green / purple accents, shared **Home** / **MQTT display** nav).

---

## 6. What to show from Influx (fields)

Queried on **2026-10-23** against **InfluxDB 1.8** on pi55. **HTTP auth is off.** One database: **`sensor_data`**.

**How devices are identified:** There are **no tag keys**. Each **measurement name is a device** (or a named event stream). One card per measurement.

**What “latest” means:** `SELECT * FROM "<measurement>" ORDER BY time DESC LIMIT 1` (or equivalent last-point query). Use that row’s **`time`** as **last updated**.

Human labels below are for the UI. Keep the Influx field names in code.

### Devices (weather / environment)

These look like live sensors (points arriving every ~15–20 seconds when we looked).

| Device (measurement) | Fields in Influx | Type | Show as (UI) | Notes from live values |
|----------------------|------------------|------|----------------|------------------------|
| **D102** | `humidity`, `pressure`, `temperature1`, `temperature2` | float | Humidity, Pressure, Temperature 1, Temperature 2 | Humidity ~percent; pressure ~Pa (around 98700); temps ~°C |
| **D103** | `pressure`, `temperature2` | float | Pressure, Temperature 2 | No humidity / temperature1 in this measurement |
| **D104** | `humidity`, `pressure`, `temperature1`, `temperature2` | float | Humidity, Pressure, Temperature 1, Temperature 2 | Same shape as D102 |
| **D108** | `humidity`, `pressure`, `temperature1`, `temperature2` | float | Humidity, Pressure, Temperature 1, Temperature 2 | Humidity was very high (~99) when sampled |
| **D109** | `humidity`, `pressure`, `temperature1`, `temperature2` | float | Humidity, Pressure, Temperature 1, Temperature 2 | Same shape as D102 |
| **D110** | `humidity`, `temperature1` | float | Humidity, Temperature 1 | No pressure / temperature2 |

If a field is **missing** on a device, do not show a blank fake row for fields that device never sends. Only show fields that exist on **that** measurement.

### RV_Power (not the same as the weather devices)

| Device (measurement) | Fields in Influx | Type | Show as (UI) | Notes |
|----------------------|------------------|------|----------------|--------|
| **RV_Power** | `Duration_Sec`, `Outage_Start` | float | Duration (seconds), Outage start | Last points were **older** than the weather devices (hours/days, not seconds). Treat as **event / outage** records. **Last updated** is still the latest point’s `time`. |

`Outage_Start` looks like a **numeric timestamp** (large integer stored as float). Display it as a **readable date/time** if we can interpret it; if not, show the raw number and note it in this file later.

### Units (first build)

Unless we learn otherwise:

- **humidity** — percent (%)
- **pressure** — pascals (Pa); we may also show hPa (value / 100) as a friendlier number
- **temperature1 / temperature2** — °C
- **Duration_Sec** — seconds
- **time** — last updated, converted to the display timezone

### New devices later

If a **new measurement** appears in `sensor_data`, the page should **grow a new card** from `SHOW MEASUREMENTS` plus last point, not only the table above. Use field keys from Influx for labels if we do not have a nicer name yet.

### Not in Influx (this inventory)

- No tag keys (`host`, `location`, etc.)
- No other databases besides `sensor_data`
- MQTT topic names are **not** stored as Influx tags here; measurement names (`D102`, …) are what we have.

---

## 7. What not to do (for now)

- No MQTT subscribe from the visitor’s browser.
- No passwords, tokens, or this policy text on the public page.
- No requirement for charts, maps, or history playback in the first build.
- Do not hide a device because it looks “stale”; show it and let the last-updated time tell the story.

---

## 8. Implementation notes (when we build)

- File: `public_html/mqttdisplay.php` (and extra PHP/JS only if needed).
- Poll: every **20 seconds** (page reload, `fetch` of a JSON helper, or similar — choose at build time).
- Query Influx for **last point per device** (or last point per measurement/tag set that defines a device).
- Shared nav with the home page.

---

## 9. Decisions

| Date | Decision |
|------|----------|
| 2026-10-23 | Page shows **current IoT state**, **per device**, refreshed **every 20 seconds**. |
| 2026-10-23 | **Read InfluxDB on pi55**, not a live MQTT connection in the page. MQTT still feeds the system; Influx is the display source. |
| 2026-10-23 | Each device card shows **when that device’s last data was received**. |
| 2026-10-23 | **Mobile:** full-width stacked cards. **Laptop:** multi-column / different arrangement. |

---

## 10. Next after this file

1. Build `mqttdisplay.php` from this policy (Influx last point per measurement, 20 s refresh, per-device last-updated, mobile vs laptop layout).
2. Confirm **`Outage_Start`** meaning for **RV_Power** if the first display of that field looks wrong.
