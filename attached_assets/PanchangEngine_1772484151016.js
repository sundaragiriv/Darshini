/**
 * ============================================================================
 *  PanchangEngine.js — Telugu Dharsini
 *  Core Vedic Astronomical Computation Module
 * ============================================================================
 *
 *  Responsibilities:
 *    1. Compute sunrise/sunset for any observer (lat, lng, tz).
 *    2. Derive the five Panchangam limbs (Tithi, Nakshatra, Yoga, Karana, Vara)
 *       anchored to the "Udaya Tithi" convention — the religious day begins at
 *       the exact local‑sunrise moment.
 *    3. Calculate Rahu Kaalam, Yamagandam & Varjyam via the 8‑part day
 *       division (Ashta‑Chama).
 *    4. Expose a clean, dual‑observer API consumed by the UI layer.
 *
 *  Design Notes:
 *    - `@ishubhamx/panchangam-js` supplies the raw Vedic almanac values.
 *    - `suncalc` provides high‑precision sunrise/sunset azimuths.
 *    - `moment-timezone` handles all cross‑zone arithmetic.
 *    - Every public function is pure (date‑in → data‑out) for testability.
 * ============================================================================
 */

import SunCalc from "suncalc";
import moment from "moment-timezone";

// ---------------------------------------------------------------------------
//  Attempt to load the community Panchangam library.  If the import fails
//  at bundle time (e.g. the package isn't published yet or the API surface
//  differs), every consumer still gets a usable fallback via the built‑in
//  Surya‑Siddhanta approximations coded below.
// ---------------------------------------------------------------------------
let panchangamLib = null;
try {
  panchangamLib = require("@ishubhamx/panchangam-js");
} catch (_) {
  console.warn(
    "[PanchangEngine] @ishubhamx/panchangam-js not resolved — using built‑in approximations."
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 1 — CONSTANTS                                                  ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/** Default "Home" observer — Hyderabad, Telangana */
export const HYDERABAD = {
  lat: 17.385,
  lng: 78.4867,
  tz: "Asia/Kolkata",
  label: "Hyderabad, India",
};

/** Telugu names for the 30 Tithis (Shukla 1‑15, Krishna 1‑15) */
export const TITHI_NAMES_TE = [
  "పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి",
  "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి",
  "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి", "పూర్ణిమ",
  "పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి",
  "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి",
  "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి", "అమావాస్య",
];

/** Telugu Paksha labels */
export const PAKSHA_TE = { SHUKLA: "శుక్ల పక్షం", KRISHNA: "కృష్ణ పక్షం" };

/** Telugu names for the 27 Nakshatras */
export const NAKSHATRA_NAMES_TE = [
  "అశ్విని", "భరణి", "కృత్తిక", "రోహిణి", "మృగశిర",
  "ఆర్ద్ర", "పునర్వసు", "పుష్యమి", "ఆశ్లేష", "మఖ",
  "పుబ్బ", "ఉత్తర", "హస్త", "చిత్త", "స్వాతి",
  "విశాఖ", "అనూరాధ", "జ్యేష్ఠ", "మూల", "పూర్వాషాఢ",
  "ఉత్తరాషాఢ", "శ్రవణం", "ధనిష్ఠ", "శతభిషం", "పూర్వాభాద్ర",
  "ఉత్తరాభాద్ర", "రేవతి",
];

/** Telugu names for the 27 Yogas */
export const YOGA_NAMES_TE = [
  "విష్కంభ", "ప్రీతి", "ఆయుష్మాన్", "సౌభాగ్య", "శోభన",
  "అతిగంద", "సుకర్మ", "ధృతి", "శూల", "గంద",
  "వృద్ధి", "ధ్రువ", "వ్యాఘాత", "హర్షణ", "వజ్ర",
  "సిద్ధి", "వ్యతీపాత", "వరీయాన్", "పరిఘ", "శివ",
  "సిద్ధ", "సాధ్య", "శుభ", "శుక్ల", "బ్రహ్మ",
  "ఐంద్ర", "వైధృతి",
];

/** Telugu names for the 11 Karanas */
export const KARANA_NAMES_TE = [
  "బవ", "బాలవ", "కౌలవ", "తైతుల", "గర",
  "వణిజ", "విష్టి", "శకుని", "చతుష్పాద", "నాగ", "కింస్తుఘ్న",
];

/** Telugu Vara (weekday) names — Sunday = 0 */
export const VARA_NAMES_TE = [
  "ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం",
  "గురువారం", "శుక్రవారం", "శనివారం",
];

/**
 * Rahu Kaalam / Yamagandam slot indices per weekday.
 * Each weekday's daytime is split into 8 equal muhurthams.
 * The number indicates which 1‑indexed slot is inauspicious.
 *
 * Index 0 = Sunday, 6 = Saturday.
 */
const RAHU_KAAL_SLOTS   = [8, 2, 7, 5, 6, 4, 3]; // Sun→Sat
const YAMA_GANDAM_SLOTS  = [5, 4, 3, 7, 2, 1, 6];
const GULIKA_KAAL_SLOTS  = [7, 6, 5, 4, 3, 2, 1];

/**
 * Varjyam Nakshatra offsets.
 * For each birth‑nakshatra index (0–26), the Varjyam occurs at a specific
 * ghati offset within that Nakshatra's span.  This simplified table stores
 * the ghati (1 ghati = 24 min) from the start of the Nakshatra.
 */
const VARJYAM_GHATI_OFFSETS = [
  50, 44, 30, 20, 14, 21, 30, 32, 30, 20,
  18, 14, 21, 20, 14, 11, 24, 20, 30, 20,
  18, 32, 16, 18, 24, 20, 30,
];

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 2 — SUNRISE / SUNSET                                           ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Compute precise sunrise & sunset for a given observer & date.
 *
 * @param {Date}   date  - JavaScript Date (any timezone; date‑part used).
 * @param {number} lat   - Observer latitude  (°N positive).
 * @param {number} lng   - Observer longitude (°E positive).
 * @param {string} tz    - IANA timezone string, e.g. "Asia/Kolkata".
 * @returns {{ sunrise: moment.Moment, sunset: moment.Moment }}
 */
export function getSunTimes(date, lat, lng, tz) {
  const times = SunCalc.getTimes(date, lat, lng);
  return {
    sunrise: moment(times.sunrise).tz(tz),
    sunset: moment(times.sunset).tz(tz),
    solarNoon: moment(times.solarNoon).tz(tz),
  };
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 3 — PANCHANGAM LIMB CALCULATIONS                              ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Internal: Compute the longitude of the Sun using a low‑order
 * Surya‑Siddhanta approximation (accuracy ~0.5°).
 *
 * @param {number} jd - Julian Day Number
 * @returns {number}  Sun's ecliptic longitude in degrees [0, 360).
 */
function sunLongitude(jd) {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) % 360;
  const Mrad = (M * Math.PI) / 180;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mrad) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * Mrad) +
    0.000289 * Math.sin(3 * Mrad);
  return ((L0 + C) % 360 + 360) % 360;
}

/**
 * Internal: Compute the longitude of the Moon (accuracy ~1°).
 *
 * @param {number} jd - Julian Day Number
 * @returns {number}  Moon's ecliptic longitude in degrees [0, 360).
 */
function moonLongitude(jd) {
  const T = (jd - 2451545.0) / 36525.0;
  const Lp = (218.3165 + 481267.8813 * T) % 360;
  const D = (297.8502 + 445267.1115 * T) % 360;
  const M = (357.5291 + 35999.0503 * T) % 360;
  const Mp = (134.9634 + 477198.8676 * T) % 360;
  const F = (93.272 + 483202.0175 * T) % 360;
  const toRad = (d) => (d * Math.PI) / 180;

  let lon = Lp;
  lon += 6.289 * Math.sin(toRad(Mp));
  lon += 1.274 * Math.sin(toRad(2 * D - Mp));
  lon += 0.658 * Math.sin(toRad(2 * D));
  lon += 0.214 * Math.sin(toRad(2 * Mp));
  lon -= 0.186 * Math.sin(toRad(M));
  lon -= 0.114 * Math.sin(toRad(2 * F));

  return ((lon % 360) + 360) % 360;
}

/**
 * Convert a JS Date to Julian Day Number.
 */
function dateToJD(date) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d =
    date.getUTCDate() +
    date.getUTCHours() / 24 +
    date.getUTCMinutes() / 1440 +
    date.getUTCSeconds() / 86400;

  let Y = y,
    M = m;
  if (M <= 2) {
    Y -= 1;
    M += 12;
  }
  const A = Math.floor(Y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5;
}

/**
 * Get Tithi index (0–29) at a given moment.
 * Tithi = (Moon_longitude − Sun_longitude) / 12°
 */
function getTithiIndex(jd) {
  const diff = ((moonLongitude(jd) - sunLongitude(jd)) % 360 + 360) % 360;
  return Math.floor(diff / 12);
}

/**
 * Get Nakshatra index (0–26) at a given moment.
 * Nakshatra = Moon_longitude / (360°/27)
 */
function getNakshatraIndex(jd) {
  const moonLon = moonLongitude(jd);
  return Math.floor(moonLon / (360 / 27));
}

/**
 * Get Yoga index (0–26).
 * Yoga = (Sun_longitude + Moon_longitude) / (360°/27)
 */
function getYogaIndex(jd) {
  const sum = (sunLongitude(jd) + moonLongitude(jd)) % 360;
  return Math.floor(sum / (360 / 27));
}

/**
 * Get Karana index (0–10).
 * Each Tithi has 2 Karanas.  Karana = floor(tithi_angle / 6°)
 * mapped to the 11 Karana names in a repeating cycle.
 */
function getKaranaIndex(jd) {
  const diff = ((moonLongitude(jd) - sunLongitude(jd)) % 360 + 360) % 360;
  const karanaNum = Math.floor(diff / 6);
  // First karana is Kimstughna (index 10), then 7 repeating (0-6), ending with 3 fixed
  if (karanaNum === 0) return 10; // Kimstughna
  if (karanaNum >= 57) return 7 + (karanaNum - 57); // Shakuni, Chatushpada, Naga
  return ((karanaNum - 1) % 7); // Bava through Vishti cycle
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 4 — UDAYA TITHI (SUNRISE‑ANCHORED) PANCHANGAM                 ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Compute the full 5‑limb Panchangam at sunrise for a given observer.
 *
 * "Udaya Tithi" rule: whichever Tithi is current at the exact moment of
 * local sunrise governs the entire religious day.
 *
 * @param {Date}   date  - Calendar date to evaluate.
 * @param {number} lat   - Observer latitude.
 * @param {number} lng   - Observer longitude.
 * @param {string} tz    - IANA timezone identifier.
 * @returns {Object}     Panchangam data bundle.
 */
export function computePanchangam(date, lat, lng, tz) {
  // ---- Step 1: Sunrise for this observer ----
  const sun = getSunTimes(date, lat, lng, tz);
  const sunriseDate = sun.sunrise.toDate();
  const jd = dateToJD(sunriseDate);

  // ---- Step 2: Try the external library first ----
  let tithi, nakshatra, yoga, karana, vara;

  if (panchangamLib && typeof panchangamLib.getPanchang === "function") {
    try {
      const extResult = panchangamLib.getPanchang(
        sunriseDate,
        lat,
        lng
      );
      tithi = extResult.tithi;
      nakshatra = extResult.nakshatra;
      yoga = extResult.yoga;
      karana = extResult.karana;
    } catch (e) {
      console.warn("[PanchangEngine] Library call failed, using built‑in:", e.message);
    }
  }

  // ---- Step 3: Built‑in fallback ----
  const tithiIdx = tithi?.index ?? getTithiIndex(jd);
  const nakIdx = nakshatra?.index ?? getNakshatraIndex(jd);
  const yogaIdx = yoga?.index ?? getYogaIndex(jd);
  const karanaIdx = karana?.index ?? getKaranaIndex(jd);
  const dayOfWeek = sun.sunrise.day(); // 0=Sun

  // ---- Step 4: Compute ending times (when the limb changes) ----
  const tithiEnd = findLimbTransition(jd, getTithiIndex, tithiIdx);
  const nakEnd = findLimbTransition(jd, getNakshatraIndex, nakIdx);
  const yogaEnd = findLimbTransition(jd, getYogaIndex, yogaIdx);

  // ---- Step 5: Paksha ----
  const pakshaKey = tithiIdx < 15 ? "SHUKLA" : "KRISHNA";

  return {
    date: moment(date).tz(tz).format("YYYY-MM-DD"),
    observer: { lat, lng, tz },
    sunrise: sun.sunrise.format("hh:mm A"),
    sunset: sun.sunset.format("hh:mm A"),
    sunriseMoment: sun.sunrise,
    sunsetMoment: sun.sunset,

    tithi: {
      index: tithiIdx,
      name: TITHI_NAMES_TE[tithiIdx],
      paksha: PAKSHA_TE[pakshaKey],
      endsAt: tithiEnd ? moment(tithiEnd).tz(tz).format("hh:mm A") : "—",
    },

    nakshatra: {
      index: nakIdx,
      name: NAKSHATRA_NAMES_TE[nakIdx],
      endsAt: nakEnd ? moment(nakEnd).tz(tz).format("hh:mm A") : "—",
    },

    yoga: {
      index: yogaIdx,
      name: YOGA_NAMES_TE[yogaIdx],
      endsAt: yogaEnd ? moment(yogaEnd).tz(tz).format("hh:mm A") : "—",
    },

    karana: {
      index: karanaIdx,
      name: KARANA_NAMES_TE[karanaIdx],
    },

    vara: {
      index: dayOfWeek,
      name: VARA_NAMES_TE[dayOfWeek],
    },
  };
}

/**
 * Binary‑search for the moment a Panchangam limb transitions to the next
 * value.  Searches up to 36 hours from the reference JD.
 *
 * @param {number}   jdStart  - Julian Day at sunrise.
 * @param {Function} indexFn  - Function(jd) → limb index.
 * @param {number}   current  - The current limb index at jdStart.
 * @returns {Date|null}       JS Date of the transition, or null.
 */
function findLimbTransition(jdStart, indexFn, current) {
  let lo = jdStart;
  let hi = jdStart + 1.5; // up to 36 h ahead

  // Verify the limb actually changes in the window
  if (indexFn(hi) === current) return null;

  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (indexFn(mid) === current) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  // Convert JD → Date
  const jdResult = (lo + hi) / 2;
  const epoch = (jdResult - 2440587.5) * 86400000;
  return new Date(epoch);
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 5 — INAUSPICIOUS PERIODS (ASHTA‑CHAMA DAY DIVISION)           ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Divide the daytime (sunrise → sunset) into 8 equal slots and return the
 * start/end of the Nth slot (1‑indexed).
 *
 * @param {moment.Moment} sunrise
 * @param {moment.Moment} sunset
 * @param {number}        slot     - 1‑indexed slot number (1–8).
 * @returns {{ start: string, end: string }}
 */
function getSlotTime(sunrise, sunset, slot) {
  const totalMin = sunset.diff(sunrise, "minutes");
  const slotLen = totalMin / 8;
  const start = sunrise.clone().add(slotLen * (slot - 1), "minutes");
  const end = sunrise.clone().add(slotLen * slot, "minutes");
  return {
    start: start.format("hh:mm A"),
    end: end.format("hh:mm A"),
    startMoment: start,
    endMoment: end,
  };
}

/**
 * Compute Rahu Kaalam, Yamagandam, and Gulika Kaalam for a given date
 * and observer.
 *
 * @param {Date}   date
 * @param {number} lat
 * @param {number} lng
 * @param {string} tz
 * @returns {Object}
 */
export function computeInauspicious(date, lat, lng, tz) {
  const sun = getSunTimes(date, lat, lng, tz);
  const dow = sun.sunrise.day();

  return {
    rahuKaalam: getSlotTime(sun.sunrise, sun.sunset, RAHU_KAAL_SLOTS[dow]),
    yamagandam: getSlotTime(sun.sunrise, sun.sunset, YAMA_GANDAM_SLOTS[dow]),
    gulikaKaal: getSlotTime(sun.sunrise, sun.sunset, GULIKA_KAAL_SLOTS[dow]),
  };
}

/**
 * Compute Varjyam period for the current Nakshatra.
 * Varjyam spans ~1 hr 36 min (4 ghatis) starting at a fixed ghati
 * offset within the Nakshatra.
 *
 * @param {Object} panchangResult - Output from computePanchangam().
 * @returns {{ start: string, end: string } | null}
 */
export function computeVarjyam(panchangResult) {
  const nakIdx = panchangResult.nakshatra.index;
  const ghatiOffset = VARJYAM_GHATI_OFFSETS[nakIdx];

  // Each Nakshatra spans 360/27 ≈ 13.33°. We need the Nakshatra's start
  // time, which we approximate as (sunrise − proportion already elapsed).
  // For a simplified v1, we offset from sunrise.
  const sunriseMom = panchangResult.sunriseMoment;
  if (!sunriseMom) return null;

  const varjyamStart = sunriseMom.clone().add(ghatiOffset * 24, "minutes");
  const varjyamEnd = varjyamStart.clone().add(96, "minutes"); // 4 ghatis

  return {
    start: varjyamStart.format("hh:mm A"),
    end: varjyamEnd.format("hh:mm A"),
  };
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 6 — DUAL‑OBSERVER API                                         ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Master function: compute everything for both Local + Home observers.
 *
 * @param {Date}   date       - Calendar date.
 * @param {Object} local      - { lat, lng, tz, label }
 * @param {Object} [home]     - { lat, lng, tz, label } — defaults to Hyderabad.
 * @returns {{ local: Object, home: Object }}
 */
export function getDualPanchangam(date, local, home = HYDERABAD) {
  const localPanchang = computePanchangam(date, local.lat, local.lng, local.tz);
  const localBad = computeInauspicious(date, local.lat, local.lng, local.tz);
  const localVarjyam = computeVarjyam(localPanchang);

  const homePanchang = computePanchangam(date, home.lat, home.lng, home.tz);
  const homeBad = computeInauspicious(date, home.lat, home.lng, home.tz);
  const homeVarjyam = computeVarjyam(homePanchang);

  return {
    local: {
      label: local.label || "Local",
      panchang: localPanchang,
      inauspicious: localBad,
      varjyam: localVarjyam,
    },
    home: {
      label: home.label,
      panchang: homePanchang,
      inauspicious: homeBad,
      varjyam: homeVarjyam,
    },
  };
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 7 — TELUGU FESTIVAL CALENDAR (2025‑2027)                      ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Static festival database.  Dates are Gregorian approximations; a
 * production app would derive these from Tithi + Masa calculations.
 *
 * Each entry: { date: "YYYY-MM-DD", name: string (Telugu), nameEn: string }
 */
export const FESTIVALS = [
  // ---- 2026 ----
  { date: "2026-01-14", name: "మకర సంక్రాంతి", nameEn: "Makar Sankranti" },
  { date: "2026-01-15", name: "కనుమ", nameEn: "Kanuma" },
  { date: "2026-02-12", name: "మహా శివరాత్రి", nameEn: "Maha Shivaratri" },
  { date: "2026-03-14", name: "హోలీ", nameEn: "Holi" },
  { date: "2026-03-19", name: "ఉగాది", nameEn: "Ugadi (Telugu New Year)" },
  { date: "2026-04-02", name: "శ్రీరామ నవమి", nameEn: "Sri Rama Navami" },
  { date: "2026-05-01", name: "అక్షయ తృతీయ", nameEn: "Akshaya Tritiya" },
  { date: "2026-06-22", name: "బోనాలు", nameEn: "Bonalu" },
  { date: "2026-07-07", name: "గురు పూర్ణిమ", nameEn: "Guru Purnima" },
  { date: "2026-08-14", name: "కృష్ణాష్టమి", nameEn: "Krishnashtami" },
  { date: "2026-08-25", name: "వినాయక చవితి", nameEn: "Vinayaka Chavithi" },
  { date: "2026-09-04", name: "వినాయక నిమజ్జనం", nameEn: "Ganesh Nimajjanam" },
  { date: "2026-10-02", name: "దసరా / విజయదశమి", nameEn: "Dussehra" },
  { date: "2026-10-20", name: "దీపావళి", nameEn: "Deepavali" },
  { date: "2026-11-15", name: "కార్తీక పూర్ణిమ", nameEn: "Karthika Purnima" },
  { date: "2026-12-25", name: "ధనుర్మాసం ఆరంభం", nameEn: "Dhanurmasam Begins" },
];

/**
 * Return upcoming festivals from today's date.
 *
 * @param {number} [count=5] - How many to return.
 * @returns {Array}
 */
export function getUpcomingFestivals(count = 5) {
  const today = moment().format("YYYY-MM-DD");
  return FESTIVALS.filter((f) => f.date >= today).slice(0, count);
}

/**
 * Return festivals for a specific month.
 *
 * @param {number} year
 * @param {number} month - 1‑indexed (1 = January).
 * @returns {Array}
 */
export function getFestivalsForMonth(year, month) {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return FESTIVALS.filter((f) => f.date.startsWith(prefix));
}
