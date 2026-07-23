# Copilot Implementation Brief — Telugu Dharsini Panchangam

> **Audience:** GitHub Copilot agent (or any coding agent).
> **Reviewer:** Claude (will review each phase's diff against the acceptance criteria here).
> **Canonical app root:** `Telugu-Dharsini-1/`. Ignore the duplicate copies in the workspace root and `archive/`.
> **Goal:** Make this a *publish-ready* Telugu Panchangam app whose daily-panchangam **content matches drikpanchang.com** (daily page only — NOT muhurat finder, horoscope, or yearly lists), with a **hybrid theme** (cinematic hero on top, light/dense scrollable content below), and honest monetization.

---

## Ground rules (read before any change)

1. **Work phase by phase, in order. Open one PR per phase.** Do not bundle phases.
2. **Do not break `npm run typecheck` or `npm run lint`.** Run both before marking a phase done.
3. **Correctness is validated against drikpanchang.com** for the test cities/dates listed in Phase 1. Screenshot or table-compare; do not self-certify by "looks right."
4. **Telugu strings already exist** in `lib/PanchangEngine.js` (TITHI_NAMES_TE, NAKSHATRA_NAMES_TE, etc.) and English mirrors. Reuse them; keep the bilingual te/en toggle that exists on Home.
5. **Do not introduce a new state library or navigation paradigm.** Stay on Expo Router + the existing `context/UserContext.tsx`.
6. **Keep changes minimal and match surrounding code style** (StyleSheet objects, font aliases via the `F` map, `Colors` from `constants/colors.ts`).
7. After each phase, **update `replit.md`** so the architecture notes stay accurate.

---

## Phase 0 — Repo hygiene (do first)

**Problem:** duplicate source trees and a dead backend inflate the build and confuse the source of truth.

Tasks:
- Treat `Telugu-Dharsini-1/` as the only app. Remove or git-ignore the workspace-root duplicates: `App.js`, `PanchangEngine.js`, `NotificationManager.js` (these are stale copies).
- The app code never imports from `server/` (express + drizzle + pg + bcrypt). **Exclude `server/`, `shared/`, `migrations/`, `drizzle.config.ts` from the shipped app build.** Move them to a `backend/` folder kept out of the Expo bundle, or delete if truly unused. Confirm nothing in `app/`, `lib/`, `context/`, `components/` imports them first.
- Single version source of truth: the About card hardcodes `Version 1.0.0` at `app/(tabs)/settings.tsx:225`. Replace with a read from `expo-constants` (`Constants.expoConfig.version`). Reconcile the version mismatch (root `app.json` = 2.0.0, canonical `Telugu-Dharsini-1/app.json` = 1.0.0). Pick one (recommend `1.0.0` for first release).

**Acceptance:**
- `npm run typecheck` and `npm run lint` pass.
- No duplicate `PanchangEngine.js` outside `Telugu-Dharsini-1/`.
- Settings About screen shows the same version string as `app.json`.

---

## Phase 1 — Engine correctness (highest priority; blocks release)

**File:** `lib/PanchangEngine.js` (and its mirror — keep them identical, or collapse to one and re-export).

### Known defects (all confirmed in current code)

1. **The accurate library is never loaded.** Line ~6 does `require("@ishubhamx/panchangam-js")` but it is **not in `package.json`**, so every computation silently falls back to the rough in-house 6-term moon series.
2. **Masam is wrong.** `getMasamName()` uses *sidereal solar* longitude but the months are labeled as Chandramana (lunar). Telugu masam is **lunar (Amanta)**. This is the most user-visible bug.
3. **Ayanamsa is hardcoded** `AYANAMSA_DEG = 23.85` ("valid 2020–2030"). It drifts and breaks after 2030.
4. **Karana** returns only one value with **no end time**; a day has 2–3 karanas.
5. **Amrit Kalam** is referenced in docs but never computed.
6. **Varjyam / Durmuhurtam** use fixed offset tables, not nakshatra-remainder math.
7. **Festivals** are a hardcoded 2025–2026 array — the app goes blank in 2027.

### Tasks (in order)

1. **Adopt an accurate source.** Add `@ishubhamx/panchangam-js` to `package.json` and actually use its result, OR switch to a stronger option (`mhah-panchang`, or `swisseph`/Swiss Ephemeris). Whatever you pick, it must drive tithi/nakshatra/yoga/karana **values and end-times**. Remove the silent empty `catch` that hides failures — log once in dev.
2. **Fix Masam:** compute true **Amanta** lunar month, and also expose **Purnimanta** label. Return both from `computePanchangam`.
3. **Dynamic Lahiri ayanamsa** (standard polynomial) replacing the hardcoded constant.
4. **Add missing fields** to the `computePanchangam` return object:
   - `moonrise`, `moonset` (use `SunCalc.getMoonTimes`).
   - `karanas`: array of `{ name, endsAt }` for the whole day (not a single value).
   - `tithiNext`, `nakshatraNext`, `yogaNext` (the upcoming limb after the current one ends).
   - `suryaRashi`, `chandraRashi` (sign names — add TE/EN tables).
   - `shakaSamvat` (year number + name), `vikramSamvat`.
5. **Compute Amrit Kalam** correctly (paired with Varjyam from the nakshatra). Re-derive Varjyam from the nakshatra remaining-fraction rather than the fixed `VARJYAM_GHATI_OFFSETS` table.
6. **Dynamic festivals:** replace the static 2025–2026 array with year-agnostic resolution (derive major lunar festivals from masam+tithi, e.g. Ugadi = Chaitra Shukla Pratipada, Vinayaka Chavithi = Bhadrapada Shukla Chaturthi, etc.). At minimum, generate a verified multi-year table (2025–2030) so no year is empty. Keep the `{ date, name, nameEn }` shape so `getFestivalsForMonth` / `getUpcomingFestivals` keep working.

### Validation (required)

Create `tests/panchang-accuracy.test.ts` (vitest — already configured). Compare engine output to **drikpanchang.com** values for:
- Cities: Hyderabad, Visakhapatnam, and one US city (e.g. New Jersey) for the diaspora case.
- Dates: today, an Amavasya, a Purnima, Ugadi, and a Sankranti boundary date.
- Assertions: tithi/nakshatra/yoga **end-times within ±2 minutes**; correct masam name; correct paksha; sunrise/sunset within ±1 min.

**Acceptance:**
- All accuracy tests pass against Drik reference values.
- `getFestivalsForMonth(2027, n)` and `getUpcomingFestivals()` return data (not empty).
- No silent fallback to the rough formulas in production paths.

---

## Phase 2 — Full-day Panchangam detail screen (Drik-style content)

**New file:** `app/panchangam/[date].tsx` (Expo Router dynamic route). A **long, light, scrollable** day page — this is the core "content like Drikpanchang" deliverable.

Section order (mirror Drik's daily page; reuse the new engine fields):
1. **Day header:** Gregorian date + Vara + Masam (Amanta) + Paksha + Samvatsara.
2. **Sun & Moon:** Sunrise, Sunset, Moonrise, Moonset.
3. **Panchang limbs (current + next, with end times):** Tithi, Nakshatra, Yoga, Karana (list all of the day).
4. **Lunar/solar context:** Amanta & Purnimanta month, Ritu, Ayana, Surya Rashi, Chandra Rashi.
5. **Samvatsara block:** Samvatsara name, Shaka Samvat, Vikram Samvat.
6. **Shubha Muhurtas:** Brahma Muhurtam, Abhijit, Amrit Kalam, Vijaya, Godhuli, Nishita.
7. **Ashubha (inauspicious):** Rahu Kalam, Yamagandam, Gulika Kalam, Durmuhurtam, Varjyam.

Implementation notes:
- Build ONE reusable `<DataRow label value time? />` component (label left, value + optional time right) — dense, hairline separators, light card. This is the Drik look.
- Bilingual: respect the existing te/en toggle (lift it to `UserContext` so it persists across screens).
- Deep-link in: the Home "smart bar" and the Calendar day-tap card should both `router.push` to `/panchangam/<ISO-date>`.

**Acceptance:**
- Every value Drik shows on its daily page is present (excluding the out-of-scope items).
- Screen scrolls; no clipped/auto-shrunk text; works for any selected date.

---

## Phase 3 — Hybrid theme unification

**Decision (already made by product owner): HYBRID.** Cinematic hero on top of Home; light, dense, scrollable content below; Calendar & Settings unified to the light language.

Tasks:
- **`app/(tabs)/index.tsx`:** Keep the cinematic header hero (header art + Vara deity + Samvatsara bar). Convert the body (Zones B/C/D) into the **light dense card system** used by the new detail screen, and make the whole screen **scrollable** (currently it's a fixed, non-scrolling layout with 8–11px labels). Either replace `assets/bg_motion.mp4` (currently a 9KB placeholder black video) with a real static hero image, or remove the video entirely (recommended — battery + legibility).
- **Shared theme tokens:** extend `constants/colors.ts` with a **saffron/orange accent** (Drik signature) plus card/border tokens. Route all three screens through these tokens.
- **`app/(tabs)/calendar.tsx` & `settings.tsx`:** already light — align their cards, dividers, and accent to the shared tokens so all tabs feel like one app.
- **Typography:** raise the minimum Telugu body font size; reduce reliance on `adjustsFontSizeToFit` / `numberOfLines={1}` on data values. Audience skews older — legibility over density-at-all-costs.

**Acceptance:**
- All three tabs + the detail screen share one card/typography/accent system.
- Home scrolls; no 8px labels; switching tabs no longer feels like switching apps.
- Light/dark is internally consistent (don't leave `userInterfaceStyle: light` in `app.json` while Home renders pure black).

---

## Phase 4 — Store blockers (required before submission)

1. **Honest monetization.** The current "Upgrade to Pro" is a fake `Alert` that flips a flag (`app/(tabs)/settings.tsx:43`) — Apple/Google reject non-functional purchase UI. Choose ONE:
   - (a) Ship v1 **fully free**, remove the Pro gating/UI for now; OR
   - (b) Wire **RevenueCat** (already in node_modules) to real products and restore-purchases.
   Whichever — the UI must be truthful.
2. **Ads:** if `AdBanner` stays, add a GDPR/UMP consent flow; otherwise strip ad code from the build.
3. **Privacy policy:** add a reachable URL (app requests location + notifications). Link it from Settings.
4. **Android `SCHEDULE_EXACT_ALARM`** (in `app.json`): add the Play Console justification or downgrade to inexact alarms.
5. **Migrate deprecated `expo-av` → `expo-video`** (`components/BackgroundVideo.native.tsx`).
6. Provide store metadata stub: app description, keywords, and a screenshot checklist in `docs/store-listing.md`.

**Acceptance:**
- `eas build` passes for iOS and Android.
- An internal-testing build installs; purchase flow (or its honest absence) works; privacy policy reachable.

---

## Out of scope (do NOT build)

- Muhurat finder, horoscope/kundli, choghadiya beyond the daily page, full-year festival catalogs, matchmaking, panchang for arbitrary historical centuries. Keep it to the **daily panchangam**.

## Suggested PR sequence

`Phase 0 → 1 → 2 → 3 → 4`. Correctness before cosmetics. Non-negotiable before any store submission: **Phase 1.2 (masam) + 1.1 (accurate end-times)** and **Phase 4.1 (honest IAP)**.

## How review works

After each phase PR, the reviewer checks the diff against that phase's **Acceptance** block and the accuracy tests. Phases will not be approved on "looks right" — Phase 1 needs the drikpanchang comparison table in the PR description.
