import SunCalc from "suncalc";
import moment from "moment-timezone";

let panchangamLib = null;
try {
  panchangamLib = require("@ishubhamx/panchangam-js");
} catch (_) {}

export const HYDERABAD = {
  lat: 17.385,
  lng: 78.4867,
  tz: "Asia/Kolkata",
  label: "Hyderabad, India",
};

// ── Telugu name tables ────────────────────────────────────────────────────────
export const TITHI_NAMES_TE = [
  "పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి",
  "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి",
  "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి", "పూర్ణిమ",
  "పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి",
  "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి",
  "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి", "అమావాస్య",
];

export const PAKSHA_TE = { SHUKLA: "శుక్ల పక్షం", KRISHNA: "కృష్ణ పక్షం" };

export const NAKSHATRA_NAMES_TE = [
  "అశ్విని", "భరణి", "కృత్తిక", "రోహిణి", "మృగశిర",
  "ఆర్ద్ర", "పునర్వసు", "పుష్యమి", "ఆశ్లేష", "మఖ",
  "పుబ్బ", "ఉత్తర", "హస్త", "చిత్త", "స్వాతి",
  "విశాఖ", "అనూరాధ", "జ్యేష్ఠ", "మూల", "పూర్వాషాఢ",
  "ఉత్తరాషాఢ", "శ్రవణం", "ధనిష్ఠ", "శతభిషం", "పూర్వాభాద్ర",
  "ఉత్తరాభాద్ర", "రేవతి",
];

export const YOGA_NAMES_TE = [
  "విష్కంభ", "ప్రీతి", "ఆయుష్మాన్", "సౌభాగ్య", "శోభన",
  "అతిగంద", "సుకర్మ", "ధృతి", "శూల", "గంద",
  "వృద్ధి", "ధ్రువ", "వ్యాఘాత", "హర్షణ", "వజ్ర",
  "సిద్ధి", "వ్యతీపాత", "వరీయాన్", "పరిఘ", "శివ",
  "సిద్ధ", "సాధ్య", "శుభ", "శుక్ల", "బ్రహ్మ",
  "ఐంద్ర", "వైధృతి",
];

export const KARANA_NAMES_TE = [
  "బవ", "బాలవ", "కౌలవ", "తైతుల", "గర",
  "వణిజ", "విష్టి", "శకుని", "చతుష్పాద", "నాగ", "కింస్తుఘ్న",
];

export const VARA_NAMES_TE = [
  "ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం",
  "గురువారం", "శుక్రవారం", "శనివారం",
];

// ── English name arrays ────────────────────────────────────────────────────────
export const TITHI_NAMES_EN = [
  "Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami",
  "Shashthi","Saptami","Ashtami","Navami","Dashami",
  "Ekadashi","Dwadashi","Trayodashi","Chaturdashi","Purnima",
  "Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami",
  "Shashthi","Saptami","Ashtami","Navami","Dashami",
  "Ekadashi","Dwadashi","Trayodashi","Chaturdashi","Amavasya",
];
export const NAKSHATRA_NAMES_EN = [
  "Ashwini","Bharani","Krittika","Rohini","Mrigashira",
  "Ardra","Punarvasu","Pushyami","Ashlesha","Makha",
  "Pubba","Uttara","Hasta","Chitra","Swati",
  "Vishakha","Anuradha","Jyeshtha","Moola","Purvashadha",
  "Uttarashadha","Shravana","Dhanishtha","Shatabhisha","Purvabhadra",
  "Uttarabhadra","Revati",
];
export const YOGA_NAMES_EN = [
  "Vishkambha","Preeti","Ayushman","Saubhagya","Shobhana",
  "Atiganda","Sukarma","Dhriti","Shoola","Ganda",
  "Vriddhi","Dhruva","Vyaghata","Harshana","Vajra",
  "Siddhi","Vyatipata","Variyana","Parigha","Shiva",
  "Siddha","Sadhya","Shubha","Shukla","Brahma",
  "Aindra","Vaidhrita",
];
export const KARANA_NAMES_EN = [
  "Bava","Balava","Kaulava","Taitila","Gara",
  "Vanij","Vishti","Shakuni","Chatushpada","Naga","Kimstughna",
];
export const VARA_NAMES_EN = [
  "Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday",
];
export const PAKSHA_EN = { SHUKLA: "Shukla Paksha", KRISHNA: "Krishna Paksha" };

// ── Samvatsara (60-year cycle) ────────────────────────────────────────────────
export const SAMVATSARA_NAMES_TE = [
  "ప్రభవ", "విభవ", "శుక్ల", "ప్రమోద", "ప్రజాపతి",
  "ఆంగీరస", "శ్రీముఖ", "భావ", "యువ", "ధాత",
  "ఈశ్వర", "బహుధాన్య", "ప్రమాది", "విక్రమ", "వృష",
  "చిత్రభాను", "స్వభాను", "తారణ", "పార్థివ", "వ్యయ",
  "సర్వజిత్", "సర్వధారి", "విరోధి", "వికృతి", "ఖర",
  "నందన", "విజయ", "జయ", "మన్మథ", "దుర్ముఖి",
  "హేవిళంబి", "విళంబి", "వికారి", "శార్వరి", "ప్లవ",
  "శుభకృత్", "శోభకృత్", "క్రోధి", "విశ్వావసు", "పరాభవ",
  "ప్లవంగ", "కీలక", "సౌమ్య", "సాధారణ", "విరోధికృత్",
  "పరీధావి", "ప్రమాదీచ", "ఆనంద", "రాక్షస", "నళ",
  "పింగళ", "కాళయుక్తి", "సిద్ధార్థి", "రౌద్ర", "దుర్మతి",
  "దుందుభి", "రుధిరోద్గారి", "రక్తాక్షి", "క్రోధన", "అక్షయ",
];

// ── Telugu Chandramana (lunar) months ────────────────────────────────────────
// Each month is named by the Chandramana tradition; index follows sidereal solar
// month (sun in Mesha=0 → Chaitra, sun in Vrishabha=1 → Vaisakha, …)
export const MASAM_NAMES_TE = [
  "చైత్రం",    // Mesha   (0)  Apr 14 – May 14
  "వైశాఖం",   // Vrishabha (1)  May 14 – Jun 14
  "జ్యేష్ఠం",  // Mithuna  (2)  Jun 14 – Jul 14
  "ఆషాఢం",    // Karkataka (3)  Jul 14 – Aug 14
  "శ్రావణం",   // Simha    (4)  Aug 14 – Sep 14
  "భాద్రపదం",  // Kanya    (5)  Sep 14 – Oct 14
  "ఆశ్వయుజం",  // Tula     (6)  Oct 14 – Nov 14
  "కార్తీకం",  // Vrishchika (7) Nov 14 – Dec 14
  "మార్గశిరం", // Dhanus   (8)  Dec 14 – Jan 14
  "పుష్యం",    // Makara   (9)  Jan 14 – Feb 12
  "మాఘం",     // Kumbha   (10) Feb 12 – Mar 14
  "ఫాల్గుణం",  // Meena    (11) Mar 14 – Apr 14
];

// ── Seasons (Rithu) ───────────────────────────────────────────────────────────
// Each season spans two consecutive solar months
export const RITHU_NAMES_TE = [
  "వసంత",   // Mesha + Vrishabha   (spring)
  "గ్రీష్మ", // Mithuna + Karkataka  (summer)
  "వర్ష",   // Simha + Kanya        (monsoon)
  "శరత్",   // Tula + Vrishchika    (autumn)
  "హేమంత",  // Dhanus + Makara      (early winter)
  "శిశిర",  // Kumbha + Meena       (late winter)
];

// ── Ayanam labels ─────────────────────────────────────────────────────────────
// Uttarayanam: Sun in Makara(270°)→Mithuna(90°)  i.e. ~Jan14–Jul14
// Dakshinayanam: Sun in Karka(90°)→Dhanus(270°)  i.e. ~Jul14–Jan14

// ── Inauspicious slots ────────────────────────────────────────────────────────
const RAHU_KAAL_SLOTS   = [8, 2, 7, 5, 6, 4, 3];
const YAMA_GANDAM_SLOTS  = [5, 4, 3, 7, 2, 1, 6];
const GULIKA_KAAL_SLOTS  = [7, 6, 5, 4, 3, 2, 1];

const VARJYAM_GHATI_OFFSETS = [
  50, 44, 30, 20, 14, 21, 30, 32, 30, 20,
  18, 14, 21, 20, 14, 11, 24, 20, 30, 20,
  18, 32, 16, 18, 24, 20, 30,
];

// ── Astronomy helpers ─────────────────────────────────────────────────────────
export function getSunTimes(date, lat, lng, tz) {
  const safeTz = (tz && moment.tz.zone(tz)) ? tz : "Asia/Kolkata";
  const times = SunCalc.getTimes(date, lat, lng);
  return {
    sunrise: moment(times.sunrise).tz(safeTz),
    sunset: moment(times.sunset).tz(safeTz),
    solarNoon: moment(times.solarNoon).tz(safeTz),
  };
}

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

// Lahiri ayanamsa (approximate, valid 2020–2030)
const AYANAMSA_DEG = 23.85;

function siderealSunLong(jd) {
  return ((sunLongitude(jd) - AYANAMSA_DEG) % 360 + 360) % 360;
}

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

function dateToJD(date) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d =
    date.getUTCDate() +
    date.getUTCHours() / 24 +
    date.getUTCMinutes() / 1440 +
    date.getUTCSeconds() / 86400;

  let Y = y, M = m;
  if (M <= 2) { Y -= 1; M += 12; }
  const A = Math.floor(Y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5;
}

function getTithiIndex(jd) {
  const diff = ((moonLongitude(jd) - sunLongitude(jd)) % 360 + 360) % 360;
  return Math.floor(diff / 12);
}

function getNakshatraIndex(jd) {
  const moonLon = moonLongitude(jd);
  return Math.floor(moonLon / (360 / 27));
}

function getYogaIndex(jd) {
  const sum = (sunLongitude(jd) + moonLongitude(jd)) % 360;
  return Math.floor(sum / (360 / 27));
}

function getKaranaIndex(jd) {
  const diff = ((moonLongitude(jd) - sunLongitude(jd)) % 360 + 360) % 360;
  const karanaNum = Math.floor(diff / 6);
  if (karanaNum === 0) return 10;
  if (karanaNum >= 57) return 7 + (karanaNum - 57);
  return ((karanaNum - 1) % 7);
}

// ── New cultural data functions ───────────────────────────────────────────────

/**
 * Samvatsara: 60-year Jupiter cycle.
 * Reference: CE 2024 Ugadi (Apr 9) = క్రోధి = index 37 (0-based).
 * Telugu year begins at Ugadi (new moon near/after Mesha Sankranti, ~Mar 19–Apr 18).
 * Conservative approximation: if before Mar 19, use previous CE year.
 */
export function getSamvatsara(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1; // 1–12
  const d = date.getDate();
  // If we haven't reached Ugadi this year (roughly pre-March 19), still in last year's samvatsara
  const teluguStartYear = (m < 3 || (m === 3 && d < 19)) ? y - 1 : y;
  const REF_YEAR  = 2024; // Ugadi 2024 = Krodhi
  const REF_INDEX = 37;   // index in SAMVATSARA_NAMES_TE (0-based)
  const idx = ((REF_INDEX + (teluguStartYear - REF_YEAR)) % 60 + 60) % 60;
  return SAMVATSARA_NAMES_TE[idx];
}

/** Solar month (Nirayana): based on sidereal sun longitude. */
function getMasamName(jd) {
  const sLon = siderealSunLong(jd);
  return MASAM_NAMES_TE[Math.floor(sLon / 30) % 12];
}

/** Ayanam: Uttarayanam (sun 270°→90°) or Dakshinayanam (sun 90°→270°). */
function getAyanamName(jd) {
  const sLon = siderealSunLong(jd);
  // Uttarayanam: sun is in Makara(9)→Mithuna(2), i.e. sLon ∈ [270, 360) ∪ [0, 90)
  return (sLon >= 90 && sLon < 270) ? "దక్షిణాయనం" : "ఉత్తరాయణం";
}

/** Rithu (season): pairs of solar months. */
function getRithuName(jd) {
  const monthIdx = Math.floor(siderealSunLong(jd) / 30) % 12;
  return RITHU_NAMES_TE[Math.floor(monthIdx / 2) % 6];
}

// ── Core engine ───────────────────────────────────────────────────────────────
export function computePanchangam(date, lat, lng, tz) {
  const sun = getSunTimes(date, lat, lng, tz);
  const sunriseDate = sun.sunrise.toDate();
  const jd = dateToJD(sunriseDate);

  let tithi, nakshatra, yoga, karana;

  if (panchangamLib && typeof panchangamLib.getPanchang === "function") {
    try {
      const extResult = panchangamLib.getPanchang(sunriseDate, lat, lng);
      tithi = extResult.tithi;
      nakshatra = extResult.nakshatra;
      yoga = extResult.yoga;
      karana = extResult.karana;
    } catch (e) {}
  }

  const tithiIdx = tithi?.index ?? getTithiIndex(jd);
  const nakIdx = nakshatra?.index ?? getNakshatraIndex(jd);
  const yogaIdx = yoga?.index ?? getYogaIndex(jd);
  const karanaIdx = karana?.index ?? getKaranaIndex(jd);
  const dayOfWeek = sun.sunrise.day();

  const tithiEnd = findLimbTransition(jd, getTithiIndex, tithiIdx);
  const nakEnd = findLimbTransition(jd, getNakshatraIndex, nakIdx);
  const yogaEnd = findLimbTransition(jd, getYogaIndex, yogaIdx);

  const pakshaKey = tithiIdx < 15 ? "SHUKLA" : "KRISHNA";

  return {
    date: moment(date).tz(tz).format("YYYY-MM-DD"),
    observer: { lat, lng, tz },
    sunrise: sun.sunrise.format("hh:mm A"),
    sunset: sun.sunset.format("hh:mm A"),
    sunriseMoment: sun.sunrise,
    sunsetMoment: sun.sunset,

    // ── Five limbs ──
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

    // ── Cultural / cosmic context ──
    masam:       getMasamName(jd),
    samvatsara:  getSamvatsara(date),
    ayanam:      getAyanamName(jd),
    rithu:       getRithuName(jd),
  };
}

function findLimbTransition(jdStart, indexFn, current) {
  let lo = jdStart;
  let hi = jdStart + 1.5;
  if (indexFn(hi) === current) return null;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (indexFn(mid) === current) { lo = mid; } else { hi = mid; }
  }
  const jdResult = (lo + hi) / 2;
  const epoch = (jdResult - 2440587.5) * 86400000;
  return new Date(epoch);
}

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

export function computeInauspicious(date, lat, lng, tz) {
  const sun = getSunTimes(date, lat, lng, tz);
  const dow = sun.sunrise.day();
  return {
    rahuKaalam: getSlotTime(sun.sunrise, sun.sunset, RAHU_KAAL_SLOTS[dow]),
    yamagandam: getSlotTime(sun.sunrise, sun.sunset, YAMA_GANDAM_SLOTS[dow]),
    gulikaKaal: getSlotTime(sun.sunrise, sun.sunset, GULIKA_KAAL_SLOTS[dow]),
  };
}

export function computeVarjyam(panchangResult) {
  const nakIdx = panchangResult.nakshatra.index;
  const ghatiOffset = VARJYAM_GHATI_OFFSETS[nakIdx];
  const sunriseMom = panchangResult.sunriseMoment;
  if (!sunriseMom) return null;
  const varjyamStart = sunriseMom.clone().add(ghatiOffset * 24, "minutes");
  const varjyamEnd = varjyamStart.clone().add(96, "minutes");
  return {
    start: varjyamStart.format("hh:mm A"),
    end: varjyamEnd.format("hh:mm A"),
  };
}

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

export const FESTIVALS = [
  // ── 2025 ──────────────────────────────────────────────────────────────────
  { date: "2025-01-14", name: "మకర సంక్రాంతి",          nameEn: "Makar Sankranti" },
  { date: "2025-01-15", name: "కనుమ",                    nameEn: "Kanuma" },
  { date: "2025-02-02", name: "మహా శివరాత్రి",           nameEn: "Maha Shivaratri" },
  { date: "2025-03-14", name: "హోలీ",                    nameEn: "Holi" },
  { date: "2025-03-30", name: "ఉగాది",                   nameEn: "Ugadi (Telugu New Year)" },
  { date: "2025-04-06", name: "శ్రీరామ నవమి",            nameEn: "Sri Rama Navami" },
  { date: "2025-04-12", name: "హనుమంత్ జయంతి",           nameEn: "Hanuman Jayanti" },
  { date: "2025-04-30", name: "అక్షయ తృతీయ",            nameEn: "Akshaya Tritiya" },
  { date: "2025-06-11", name: "రథ సప్తమి",               nameEn: "Rath Saptami" },
  { date: "2025-07-11", name: "గురు పూర్ణిమ",            nameEn: "Guru Purnima" },
  { date: "2025-07-14", name: "బోనాలు ఆరంభం",           nameEn: "Bonalu (Begins)" },
  { date: "2025-08-16", name: "కృష్ణాష్టమి",            nameEn: "Krishnashtami" },
  { date: "2025-08-27", name: "వినాయక చవితి",            nameEn: "Vinayaka Chavithi" },
  { date: "2025-09-05", name: "వినాయక నిమజ్జనం",         nameEn: "Ganesh Nimajjanam" },
  { date: "2025-10-02", name: "మహాలయ అమావాస్య",          nameEn: "Mahalaya Amavasya" },
  { date: "2025-10-02", name: "గాంధీ జయంతి",             nameEn: "Gandhi Jayanti" },
  { date: "2025-10-10", name: "దసరా / విజయదశమి",         nameEn: "Dussehra" },
  { date: "2025-10-20", name: "దీపావళి",                 nameEn: "Deepavali" },
  { date: "2025-11-05", name: "కార్తీక పూర్ణిమ",         nameEn: "Karthika Purnima" },
  { date: "2025-11-16", name: "వైకుంఠ ఏకాదశి",           nameEn: "Vaikunta Ekadashi" },
  { date: "2025-12-11", name: "ధనుర్మాసం ఆరంభం",         nameEn: "Dhanurmasam Begins" },
  { date: "2025-12-25", name: "క్రిస్మస్",               nameEn: "Christmas" },
  // ── 2026 ──────────────────────────────────────────────────────────────────
  { date: "2026-01-14", name: "మకర సంక్రాంతి",           nameEn: "Makar Sankranti" },
  { date: "2026-01-15", name: "కనుమ",                    nameEn: "Kanuma" },
  { date: "2026-01-26", name: "గణతంత్ర దినోత్సవం",        nameEn: "Republic Day" },
  { date: "2026-02-12", name: "మహా శివరాత్రి",           nameEn: "Maha Shivaratri" },
  { date: "2026-03-14", name: "హోలీ",                    nameEn: "Holi" },
  { date: "2026-03-19", name: "ఉగాది",                   nameEn: "Ugadi (Telugu New Year)" },
  { date: "2026-04-02", name: "శ్రీరామ నవమి",            nameEn: "Sri Rama Navami" },
  { date: "2026-04-03", name: "హనుమంత్ జయంతి",           nameEn: "Hanuman Jayanti" },
  { date: "2026-05-01", name: "అక్షయ తృతీయ",            nameEn: "Akshaya Tritiya" },
  { date: "2026-06-10", name: "వట సావిత్రి",             nameEn: "Vat Savitri" },
  { date: "2026-06-22", name: "బోనాలు",                  nameEn: "Bonalu" },
  { date: "2026-07-07", name: "గురు పూర్ణిమ",            nameEn: "Guru Purnima" },
  { date: "2026-08-14", name: "కృష్ణాష్టమి",            nameEn: "Krishnashtami" },
  { date: "2026-08-25", name: "వినాయక చవితి",            nameEn: "Vinayaka Chavithi" },
  { date: "2026-09-04", name: "వినాయక నిమజ్జనం",         nameEn: "Ganesh Nimajjanam" },
  { date: "2026-10-02", name: "గాంధీ జయంతి",             nameEn: "Gandhi Jayanti" },
  { date: "2026-10-02", name: "దసరా / విజయదశమి",         nameEn: "Dussehra" },
  { date: "2026-10-20", name: "దీపావళి",                 nameEn: "Deepavali" },
  { date: "2026-11-05", name: "వైకుంఠ ఏకాదశి",           nameEn: "Vaikunta Ekadashi" },
  { date: "2026-11-15", name: "కార్తీక పూర్ణిమ",         nameEn: "Karthika Purnima" },
  { date: "2026-12-25", name: "ధనుర్మాసం ఆరంభం",         nameEn: "Dhanurmasam Begins" },
];

export function getUpcomingFestivals(count = 5) {
  const today = moment().format("YYYY-MM-DD");
  return FESTIVALS.filter((f) => f.date >= today).slice(0, count);
}

export function getFestivalsForMonth(year, month) {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return FESTIVALS.filter((f) => f.date.startsWith(prefix));
}
