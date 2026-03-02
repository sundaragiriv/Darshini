/**
 * ============================================================================
 *  App.js — Telugu Dharsini
 *  Main Entry Point · Tab Navigation · Dual‑Dashboard UI
 * ============================================================================
 *
 *  Architecture:
 *    ┌─────────────────────────────────────────────────────┐
 *    │  UserProvider  (isPro, observer, home location)      │
 *    │  ├── BottomTabNavigator                             │
 *    │  │   ├── HomeScreen (Dual PanchangCard + Muhurtham) │
 *    │  │   ├── CalendarScreen (Monthly + FestivalGrid)    │
 *    │  │   └── SettingsScreen (Location, Pro, Notifs)     │
 *    │  └── AdBanner (Free tier only)                      │
 *    └─────────────────────────────────────────────────────┘
 *
 *  Colors: Deep Maroon #800000 · Gold #D4AF37 · Cream #FFF8E7
 * ============================================================================
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Switch,
  Platform,
  Dimensions,
  StatusBar,
  Alert,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import * as Location from "expo-location";
import * as Font from "expo-font";
import AsyncStorage from "@react-native-async-storage/async-storage";
import moment from "moment-timezone";

import {
  getDualPanchangam,
  computeInauspicious,
  computeVarjyam,
  getUpcomingFestivals,
  getFestivalsForMonth,
  HYDERABAD,
  VARA_NAMES_TE,
} from "./PanchangEngine";

import { initializeNotifications, savePreferencesAndReschedule } from "./NotificationManager";

const { width: SCREEN_W } = Dimensions.get("window");

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  THEME                                                                   ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

const T = {
  maroon: "#800000",
  maroonDark: "#5C0000",
  maroonLight: "#9A1515",
  gold: "#D4AF37",
  goldLight: "#E8D48B",
  goldPale: "#F5EBC8",
  cream: "#FFF8E7",
  white: "#FFFFFF",
  black: "#1A1A1A",
  gray: "#8E8E93",
  grayLight: "#F2F2F7",
  danger: "#C0392B",
  success: "#27AE60",
  cardShadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
};

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  USER CONTEXT (Freemium Logic)                                          ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

const UserContext = createContext();

/**
 * Global state provider.
 * Manages: isPro, local observer, home observer, notification prefs.
 */
function UserProvider({ children }) {
  const [isPro, setIsPro] = useState(false);
  const [localObserver, setLocalObserver] = useState(null);
  const [homeObserver, setHomeObserver] = useState(HYDERABAD);
  const [loading, setLoading] = useState(true);
  const [notifPrefs, setNotifPrefs] = useState({
    dailyEnabled: true,
    festivalsEnabled: true,
  });

  // ── Load persisted state ──────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem("@dharsini/user");
        if (stored) {
          const data = JSON.parse(stored);
          if (data.isPro) setIsPro(data.isPro);
          if (data.homeObserver) setHomeObserver(data.homeObserver);
          if (data.notifPrefs) setNotifPrefs(data.notifPrefs);
        }
      } catch (e) {
        console.warn("Failed to load user prefs:", e);
      }
    })();
  }, []);

  // ── Acquire GPS location ──────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          // Fallback: use Hyderabad as local too
          setLocalObserver({ ...HYDERABAD, label: "Location Unavailable" });
          setLoading(false);
          return;
        }

        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        // Reverse geocode for a friendly label
        let label = "Current Location";
        try {
          const [geo] = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          if (geo) {
            label = [geo.city, geo.region].filter(Boolean).join(", ") || label;
          }
        } catch (_) {}

        const tz = moment.tz.guess();
        setLocalObserver({
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          tz,
          label,
        });
      } catch (e) {
        console.warn("Location error:", e);
        setLocalObserver({ ...HYDERABAD, label: "Default (Hyderabad)" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Initialize notifications once location is known ────────────────────
  useEffect(() => {
    if (localObserver) {
      initializeNotifications(localObserver);
    }
  }, [localObserver]);

  // ── Persist on change ─────────────────────────────────────────────────
  const persist = useCallback(async (updates) => {
    const current = { isPro, homeObserver, notifPrefs, ...updates };
    await AsyncStorage.setItem("@dharsini/user", JSON.stringify(current));
  }, [isPro, homeObserver, notifPrefs]);

  const upgradeToPro = useCallback(() => {
    setIsPro(true);
    persist({ isPro: true });
  }, [persist]);

  const updateHome = useCallback((obs) => {
    setHomeObserver(obs);
    persist({ homeObserver: obs });
  }, [persist]);

  const updateNotifPrefs = useCallback(async (prefs) => {
    setNotifPrefs(prefs);
    persist({ notifPrefs: prefs });
    if (localObserver) {
      await savePreferencesAndReschedule({ ...prefs, observer: localObserver });
    }
  }, [localObserver, persist]);

  const value = useMemo(() => ({
    isPro,
    localObserver,
    homeObserver,
    loading,
    notifPrefs,
    upgradeToPro,
    updateHome,
    updateNotifPrefs,
  }), [isPro, localObserver, homeObserver, loading, notifPrefs, upgradeToPro, updateHome, updateNotifPrefs]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

function useUser() {
  return useContext(UserContext);
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SHARED UI COMPONENTS                                                   ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/** Decorative gold border strip */
function GoldDivider() {
  return (
    <View style={s.goldDivider}>
      <View style={s.goldDividerLine} />
      <Text style={s.goldDividerOm}>☙</Text>
      <View style={s.goldDividerLine} />
    </View>
  );
}

/** Section header with Telugu styling */
function SectionHeader({ title, subtitle }) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle}>{title}</Text>
      {subtitle && <Text style={s.sectionSubtitle}>{subtitle}</Text>}
    </View>
  );
}

/** A single Panchangam data row */
function DataRow({ label, value, endTime, highlight }) {
  return (
    <View style={[s.dataRow, highlight && s.dataRowHighlight]}>
      <Text style={s.dataLabel}>{label}</Text>
      <View style={s.dataValueWrap}>
        <Text style={s.dataValue}>{value}</Text>
        {endTime && <Text style={s.dataEndTime}>⏳ {endTime} వరకు</Text>}
      </View>
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  PanchangCard — Split‑View Dual Observer                                ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * PanchangCard.js (inlined)
 *
 * Renders the five Panchangam limbs in a split layout:
 *   Left column  → Local observer
 *   Right column → Home (India) observer
 *
 * If user is Free tier, the Home column shows a "Pro" lock overlay.
 */
function PanchangCard({ dualData }) {
  const { isPro } = useUser();

  if (!dualData) return null;

  const { local, home } = dualData;

  return (
    <View style={[s.card, T.cardShadow]}>
      {/* ── Card Header ─────────────────────────────────────────── */}
      <View style={s.cardHeader}>
        <View style={s.cardHeaderBadge}>
          <Text style={s.cardHeaderDay}>{local.panchang.vara.name}</Text>
          <Text style={s.cardHeaderDate}>{local.panchang.date}</Text>
        </View>
        <Text style={s.cardHeaderPaksha}>{local.panchang.tithi.paksha}</Text>
      </View>

      <GoldDivider />

      {/* ── Dual Column Layout ──────────────────────────────────── */}
      <View style={s.dualColumns}>
        {/* Left: Local */}
        <View style={s.column}>
          <Text style={s.columnLabel}>📍 {local.label}</Text>
          <Text style={s.sunTime}>
            🌅 {local.panchang.sunrise}  🌇 {local.panchang.sunset}
          </Text>
          <DataRow label="తిథి" value={local.panchang.tithi.name} endTime={local.panchang.tithi.endsAt} />
          <DataRow label="నక్షత్రం" value={local.panchang.nakshatra.name} endTime={local.panchang.nakshatra.endsAt} />
          <DataRow label="యోగం" value={local.panchang.yoga.name} endTime={local.panchang.yoga.endsAt} />
          <DataRow label="కరణం" value={local.panchang.karana.name} />
        </View>

        {/* Center Divider */}
        <View style={s.verticalDivider} />

        {/* Right: Home */}
        <View style={s.column}>
          <Text style={s.columnLabel}>🏠 {home.label}</Text>
          {isPro ? (
            <>
              <Text style={s.sunTime}>
                🌅 {home.panchang.sunrise}  🌇 {home.panchang.sunset}
              </Text>
              <DataRow label="తిథి" value={home.panchang.tithi.name} endTime={home.panchang.tithi.endsAt} />
              <DataRow label="నక్షత్రం" value={home.panchang.nakshatra.name} endTime={home.panchang.nakshatra.endsAt} />
              <DataRow label="యోగం" value={home.panchang.yoga.name} endTime={home.panchang.yoga.endsAt} />
              <DataRow label="కరణం" value={home.panchang.karana.name} />
            </>
          ) : (
            <View style={s.proLock}>
              <Text style={s.proLockIcon}>🔒</Text>
              <Text style={s.proLockText}>ప్రో వెర్షన్{"\n"}అవసరం</Text>
              <Text style={s.proLockSub}>Dual Timezone Sync</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  MuhurthamCard — Inauspicious Periods                                   ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

function MuhurthamCard({ dualData }) {
  if (!dualData) return null;
  const { local } = dualData;

  return (
    <View style={[s.card, T.cardShadow]}>
      <SectionHeader title="ముహూర్తాలు" subtitle="Inauspicious Periods" />
      <GoldDivider />

      <DataRow
        label="రాహు కాలం"
        value={`${local.inauspicious.rahuKaalam.start} – ${local.inauspicious.rahuKaalam.end}`}
        highlight
      />
      <DataRow
        label="యమగండం"
        value={`${local.inauspicious.yamagandam.start} – ${local.inauspicious.yamagandam.end}`}
        highlight
      />
      <DataRow
        label="గులిక కాలం"
        value={`${local.inauspicious.gulikaKaal.start} – ${local.inauspicious.gulikaKaal.end}`}
      />
      {local.varjyam && (
        <DataRow
          label="వర్జ్యం"
          value={`${local.varjyam.start} – ${local.varjyam.end}`}
          highlight
        />
      )}
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  FestivalGrid — Upcoming Festivals Scroll                               ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

function FestivalGrid({ festivals, compact }) {
  if (!festivals || festivals.length === 0) {
    return (
      <View style={s.emptyState}>
        <Text style={s.emptyText}>రాబోయే పండగలు లేవు</Text>
      </View>
    );
  }

  return (
    <View>
      {festivals.map((f, idx) => {
        const festDate = moment(f.date);
        const daysAway = festDate.diff(moment(), "days");
        const isToday = daysAway === 0;
        const isTomorrow = daysAway === 1;

        return (
          <View
            key={f.date + f.nameEn}
            style={[
              s.festivalRow,
              isToday && s.festivalRowToday,
              idx < festivals.length - 1 && s.festivalRowBorder,
            ]}
          >
            {/* Date Badge */}
            <View style={[s.festDateBadge, isToday && s.festDateBadgeToday]}>
              <Text style={s.festDateDay}>{festDate.format("DD")}</Text>
              <Text style={s.festDateMonth}>{festDate.format("MMM")}</Text>
            </View>

            {/* Details */}
            <View style={s.festDetails}>
              <Text style={s.festNameTe}>{f.name}</Text>
              {!compact && <Text style={s.festNameEn}>{f.nameEn}</Text>}
            </View>

            {/* Countdown */}
            <View style={s.festCountdown}>
              {isToday ? (
                <Text style={s.festCountdownToday}>ఈ రోజు!</Text>
              ) : isTomorrow ? (
                <Text style={s.festCountdownSoon}>రేపు</Text>
              ) : (
                <Text style={s.festCountdownDays}>{daysAway} రోజులు</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  AdBanner Placeholder (Free Tier)                                       ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * 50px banner placeholder for Google AdMob.
 * In production, replace with:
 *   import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
 */
function AdBanner() {
  const { isPro } = useUser();
  if (isPro) return null;

  return (
    <View style={s.adBanner}>
      <Text style={s.adBannerText}>
        — Ad Placeholder (Google AdMob) —
      </Text>
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SCREEN: HOME                                                           ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState(null);
  const [festivals, setFestivals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => {
    if (!localObserver) return;

    const today = new Date();
    const data = getDualPanchangam(today, localObserver, homeObserver);
    setDualData(data);
    setFestivals(getUpcomingFestivals(5));
  }, [localObserver, homeObserver]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
    setRefreshing(false);
  }, [loadData]);

  if (loading || !dualData) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="large" color={T.gold} />
        <Text style={s.loadingText}>పంచాంగం లెక్కిస్తోంది…</Text>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <StatusBar barStyle="light-content" backgroundColor={T.maroonDark} />

      {/* ── Header Banner ────────────────────────────────────── */}
      <View style={s.headerBanner}>
        <Text style={s.headerTitle}>తెలుగు దర్శిని</Text>
        <Text style={s.headerSubtitle}>Telugu Panchangam</Text>
      </View>

      <ScrollView
        style={s.scrollBody}
        contentContainerStyle={s.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={T.gold}
            colors={[T.maroon]}
          />
        }
      >
        <PanchangCard dualData={dualData} />
        <MuhurthamCard dualData={dualData} />

        {/* ── Upcoming Festivals ─────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader title="రాబోయే పండగలు" subtitle="Upcoming Festivals" />
          <GoldDivider />
          <FestivalGrid festivals={festivals} compact />
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <AdBanner />
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SCREEN: CALENDAR                                                       ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

function CalendarScreen() {
  const { localObserver } = useUser();
  const [selectedMonth, setSelectedMonth] = useState(moment().month() + 1);
  const [selectedYear] = useState(moment().year());
  const [monthFestivals, setMonthFestivals] = useState([]);
  const [selectedDayPanchang, setSelectedDayPanchang] = useState(null);
  const [selectedDate, setSelectedDate] = useState(moment().date());

  const MONTHS_TE = [
    "జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్",
    "జూలై", "ఆగష్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్",
  ];

  useEffect(() => {
    setMonthFestivals(getFestivalsForMonth(selectedYear, selectedMonth));
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (localObserver) {
      const d = new Date(selectedYear, selectedMonth - 1, selectedDate);
      const p = getDualPanchangam(d, localObserver);
      setSelectedDayPanchang(p);
    }
  }, [selectedDate, selectedMonth, localObserver, selectedYear]);

  const daysInMonth = moment(`${selectedYear}-${selectedMonth}`, "YYYY-M").daysInMonth();
  const firstDayOfWeek = moment(`${selectedYear}-${selectedMonth}-01`, "YYYY-M-DD").day();

  return (
    <View style={s.screen}>
      <StatusBar barStyle="light-content" backgroundColor={T.maroonDark} />
      <View style={s.headerBanner}>
        <Text style={s.headerTitle}>పంచాంగ దర్శిని</Text>
        <Text style={s.headerSubtitle}>Calendar View</Text>
      </View>

      <ScrollView style={s.scrollBody} contentContainerStyle={s.scrollContent}>
        {/* ── Month Selector ──────────────────────────────────── */}
        <View style={s.monthSelector}>
          <TouchableOpacity
            onPress={() => setSelectedMonth((m) => (m > 1 ? m - 1 : 12))}
            style={s.monthArrow}
          >
            <Text style={s.monthArrowText}>◀</Text>
          </TouchableOpacity>
          <Text style={s.monthName}>
            {MONTHS_TE[selectedMonth - 1]} {selectedYear}
          </Text>
          <TouchableOpacity
            onPress={() => setSelectedMonth((m) => (m < 12 ? m + 1 : 1))}
            style={s.monthArrow}
          >
            <Text style={s.monthArrowText}>▶</Text>
          </TouchableOpacity>
        </View>

        {/* ── Calendar Grid ───────────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          {/* Day of week headers */}
          <View style={s.calWeekRow}>
            {["ఆ", "సో", "మం", "బు", "గు", "శు", "శ"].map((d, i) => (
              <Text key={i} style={[s.calWeekDay, i === 0 && { color: T.danger }]}>
                {d}
              </Text>
            ))}
          </View>

          {/* Date cells */}
          <View style={s.calGrid}>
            {/* Empty cells for days before the 1st */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <View key={`empty-${i}`} style={s.calCell} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected = day === selectedDate;
              const isToday =
                day === moment().date() &&
                selectedMonth === moment().month() + 1 &&
                selectedYear === moment().year();
              const hasFestival = monthFestivals.some(
                (f) => parseInt(f.date.split("-")[2], 10) === day
              );

              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    s.calCell,
                    isSelected && s.calCellSelected,
                    isToday && !isSelected && s.calCellToday,
                  ]}
                  onPress={() => setSelectedDate(day)}
                >
                  <Text
                    style={[
                      s.calCellText,
                      isSelected && s.calCellTextSelected,
                      isToday && !isSelected && s.calCellTextToday,
                    ]}
                  >
                    {day}
                  </Text>
                  {hasFestival && <View style={s.calFestivalDot} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Selected Day Panchangam ─────────────────────────── */}
        {selectedDayPanchang && (
          <View style={[s.card, T.cardShadow]}>
            <SectionHeader
              title={`${selectedDate} ${MONTHS_TE[selectedMonth - 1]}`}
              subtitle={selectedDayPanchang.local.panchang.vara.name}
            />
            <GoldDivider />
            <DataRow label="తిథి" value={selectedDayPanchang.local.panchang.tithi.name} />
            <DataRow label="నక్షత్రం" value={selectedDayPanchang.local.panchang.nakshatra.name} />
            <DataRow label="యోగం" value={selectedDayPanchang.local.panchang.yoga.name} />
            <DataRow
              label="సూర్యోదయం"
              value={selectedDayPanchang.local.panchang.sunrise}
            />
            <DataRow
              label="సూర్యాస్తమయం"
              value={selectedDayPanchang.local.panchang.sunset}
            />
          </View>
        )}

        {/* ── Month's Festivals ───────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader
            title={`${MONTHS_TE[selectedMonth - 1]} పండగలు`}
            subtitle="Festivals This Month"
          />
          <GoldDivider />
          <FestivalGrid festivals={monthFestivals} />
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <AdBanner />
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SCREEN: SETTINGS                                                       ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

function SettingsScreen() {
  const {
    isPro,
    localObserver,
    homeObserver,
    notifPrefs,
    upgradeToPro,
    updateNotifPrefs,
  } = useUser();

  const handleUpgrade = () => {
    Alert.alert(
      "ప్రో వెర్షన్ (Pro Version)",
      "Unlock dual-timezone sync, remove ads, and enable home screen widgets.\n\nThis is a demo — tap Confirm to simulate upgrade.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: upgradeToPro },
      ]
    );
  };

  return (
    <View style={s.screen}>
      <StatusBar barStyle="light-content" backgroundColor={T.maroonDark} />
      <View style={s.headerBanner}>
        <Text style={s.headerTitle}>అమరికలు</Text>
        <Text style={s.headerSubtitle}>Settings</Text>
      </View>

      <ScrollView style={s.scrollBody} contentContainerStyle={s.scrollContent}>
        {/* ── Account Status ──────────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader title="ఖాతా స్థితి" subtitle="Account" />
          <GoldDivider />
          <View style={s.settingRow}>
            <Text style={s.settingLabel}>Plan</Text>
            <View style={[s.badge, isPro ? s.badgePro : s.badgeFree]}>
              <Text style={s.badgeText}>{isPro ? "✦ PRO" : "FREE"}</Text>
            </View>
          </View>
          {!isPro && (
            <TouchableOpacity style={s.upgradeBtn} onPress={handleUpgrade}>
              <Text style={s.upgradeBtnText}>⭐ ప్రో కు అప్‌గ్రేడ్ చేయండి</Text>
              <Text style={s.upgradeBtnSub}>Upgrade to Pro</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Location ────────────────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader title="స్థానం" subtitle="Location" />
          <GoldDivider />
          <View style={s.settingRow}>
            <Text style={s.settingLabel}>📍 Local</Text>
            <Text style={s.settingValue} numberOfLines={1}>
              {localObserver?.label || "Detecting…"}
            </Text>
          </View>
          <View style={s.settingRow}>
            <Text style={s.settingLabel}>🏠 Home</Text>
            <Text style={s.settingValue}>{homeObserver.label}</Text>
          </View>
          {localObserver && (
            <Text style={s.settingCoords}>
              {localObserver.lat.toFixed(4)}°N, {localObserver.lng.toFixed(4)}°E · {localObserver.tz}
            </Text>
          )}
        </View>

        {/* ── Notifications ───────────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader title="నోటిఫికేషన్లు" subtitle="Notifications" />
          <GoldDivider />
          <View style={s.settingRow}>
            <View>
              <Text style={s.settingLabel}>Daily Panchangam</Text>
              <Text style={s.settingHint}>Arrives at sunrise</Text>
            </View>
            <Switch
              value={notifPrefs.dailyEnabled}
              onValueChange={(val) =>
                updateNotifPrefs({ ...notifPrefs, dailyEnabled: val })
              }
              trackColor={{ false: T.gray, true: T.goldLight }}
              thumbColor={notifPrefs.dailyEnabled ? T.gold : T.grayLight}
            />
          </View>
          <View style={s.settingRow}>
            <View>
              <Text style={s.settingLabel}>Festival Reminders</Text>
              <Text style={s.settingHint}>24 hours before each festival</Text>
            </View>
            <Switch
              value={notifPrefs.festivalsEnabled}
              onValueChange={(val) =>
                updateNotifPrefs({ ...notifPrefs, festivalsEnabled: val })
              }
              trackColor={{ false: T.gray, true: T.goldLight }}
              thumbColor={notifPrefs.festivalsEnabled ? T.gold : T.grayLight}
            />
          </View>
        </View>

        {/* ── Pro Features ────────────────────────────────────── */}
        <View style={[s.card, T.cardShadow]}>
          <SectionHeader title="ప్రో ఫీచర్లు" subtitle="Pro Features" />
          <GoldDivider />
          {[
            { icon: "🌐", label: "Dual Timezone Sync", desc: "Compare Local vs India timings" },
            { icon: "📵", label: "Ad‑Free Experience", desc: "Remove all advertisements" },
            { icon: "📱", label: "Home Screen Widgets", desc: "Glanceable daily Panchangam" },
          ].map((feat, i) => (
            <View key={i} style={[s.settingRow, { alignItems: "flex-start" }]}>
              <Text style={{ fontSize: 24, marginRight: 12 }}>{feat.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.settingLabel}>{feat.label}</Text>
                <Text style={s.settingHint}>{feat.desc}</Text>
              </View>
              <Text style={{ color: isPro ? T.success : T.gray, fontWeight: "700" }}>
                {isPro ? "✓" : "🔒"}
              </Text>
            </View>
          ))}
        </View>

        {/* ── About ───────────────────────────────────────────── */}
        <View style={[s.card, T.cardShadow, { alignItems: "center" }]}>
          <Text style={[s.settingLabel, { fontSize: 16 }]}>తెలుగు దర్శిని</Text>
          <Text style={s.settingHint}>Version 1.0.0 · Built with 🙏</Text>
          <Text style={[s.settingHint, { marginTop: 4 }]}>
            Panchangam Engine: Surya Siddhanta + SunCalc
          </Text>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <AdBanner />
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  TAB NAVIGATOR                                                          ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }) {
  const icons = { Home: "🏠", Calendar: "📅", Settings: "⚙️" };
  return (
    <View style={{ alignItems: "center" }}>
      <Text style={{ fontSize: focused ? 22 : 20 }}>{icons[label] || "?"}</Text>
      <Text
        style={{
          fontSize: 10,
          color: focused ? T.gold : T.gray,
          fontWeight: focused ? "700" : "400",
          marginTop: 2,
        }}
      >
        {label === "Home" ? "హోమ్" : label === "Calendar" ? "క్యాలెండర్" : "అమరికలు"}
      </Text>
    </View>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  APP ROOT                                                               ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

export default function App() {
  return (
    <UserProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused }) => (
              <TabIcon label={route.name} focused={focused} />
            ),
            tabBarShowLabel: false,
            tabBarStyle: {
              backgroundColor: T.maroonDark,
              borderTopColor: T.gold,
              borderTopWidth: 1.5,
              height: Platform.OS === "ios" ? 88 : 64,
              paddingBottom: Platform.OS === "ios" ? 24 : 8,
              paddingTop: 8,
            },
          })}
        >
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Calendar" component={CalendarScreen} />
          <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </UserProvider>
  );
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  STYLES                                                                 ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

const s = StyleSheet.create({
  // ── Screens ────────────────────────────────────────────────────────────
  screen: { flex: 1, backgroundColor: T.cream },
  loadingScreen: {
    flex: 1,
    backgroundColor: T.maroon,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: T.goldLight, fontSize: 16, marginTop: 16 },

  // ── Header Banner ─────────────────────────────────────────────────────
  headerBanner: {
    backgroundColor: T.maroon,
    paddingTop: Platform.OS === "ios" ? 56 : StatusBar.currentHeight + 16,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 2,
    borderBottomColor: T.gold,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: T.gold,
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 13,
    color: T.goldLight,
    marginTop: 2,
    letterSpacing: 0.5,
  },

  // ── Scroll ────────────────────────────────────────────────────────────
  scrollBody: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 0 },

  // ── Cards ─────────────────────────────────────────────────────────────
  card: {
    backgroundColor: T.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: T.goldPale,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardHeaderBadge: {},
  cardHeaderDay: { fontSize: 20, fontWeight: "800", color: T.maroon },
  cardHeaderDate: { fontSize: 12, color: T.gray, marginTop: 2 },
  cardHeaderPaksha: {
    fontSize: 14,
    fontWeight: "600",
    color: T.gold,
    backgroundColor: T.maroon,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },

  // ── Gold Divider ──────────────────────────────────────────────────────
  goldDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  goldDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: T.goldPale,
  },
  goldDividerOm: {
    marginHorizontal: 10,
    fontSize: 14,
    color: T.gold,
  },

  // ── Section Headers ───────────────────────────────────────────────────
  sectionHeader: { marginBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: T.maroon },
  sectionSubtitle: { fontSize: 12, color: T.gray, marginTop: 2 },

  // ── Dual Columns ──────────────────────────────────────────────────────
  dualColumns: { flexDirection: "row" },
  column: { flex: 1, paddingHorizontal: 4 },
  columnLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: T.maroon,
    marginBottom: 6,
    textAlign: "center",
  },
  sunTime: {
    fontSize: 11,
    color: T.gray,
    textAlign: "center",
    marginBottom: 8,
  },
  verticalDivider: {
    width: 1.5,
    backgroundColor: T.goldPale,
    marginHorizontal: 6,
  },

  // ── Data Rows ─────────────────────────────────────────────────────────
  dataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 6,
    marginVertical: 1,
  },
  dataRowHighlight: {
    backgroundColor: "#FFF0F0",
  },
  dataLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: T.maroon,
    minWidth: 56,
  },
  dataValueWrap: { flex: 1, alignItems: "flex-end" },
  dataValue: {
    fontSize: 13,
    fontWeight: "600",
    color: T.black,
    textAlign: "right",
  },
  dataEndTime: { fontSize: 10, color: T.gray, marginTop: 1 },

  // ── Pro Lock ──────────────────────────────────────────────────────────
  proLock: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
    opacity: 0.6,
  },
  proLockIcon: { fontSize: 32 },
  proLockText: {
    fontSize: 14,
    fontWeight: "700",
    color: T.maroon,
    textAlign: "center",
    marginTop: 8,
  },
  proLockSub: { fontSize: 11, color: T.gray, marginTop: 4 },

  // ── Festival Grid ─────────────────────────────────────────────────────
  festivalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  festivalRowToday: {
    backgroundColor: "#FFF5E6",
    borderRadius: 10,
  },
  festivalRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: T.goldPale,
  },
  festDateBadge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: T.maroon,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  festDateBadgeToday: { backgroundColor: T.gold },
  festDateDay: { fontSize: 16, fontWeight: "800", color: T.white },
  festDateMonth: { fontSize: 9, fontWeight: "600", color: T.goldLight },
  festDetails: { flex: 1 },
  festNameTe: { fontSize: 14, fontWeight: "700", color: T.black },
  festNameEn: { fontSize: 11, color: T.gray, marginTop: 2 },
  festCountdown: { marginLeft: 8 },
  festCountdownToday: { fontSize: 12, fontWeight: "800", color: T.gold },
  festCountdownSoon: { fontSize: 12, fontWeight: "700", color: T.maroonLight },
  festCountdownDays: { fontSize: 11, color: T.gray },

  // ── Ad Banner ─────────────────────────────────────────────────────────
  adBanner: {
    height: 50,
    backgroundColor: T.grayLight,
    justifyContent: "center",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#ccc",
  },
  adBannerText: { fontSize: 11, color: T.gray },

  // ── Calendar ──────────────────────────────────────────────────────────
  monthSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  monthArrow: { padding: 12 },
  monthArrowText: { fontSize: 20, color: T.maroon },
  monthName: { fontSize: 20, fontWeight: "800", color: T.maroon },

  calWeekRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  calWeekDay: {
    width: SCREEN_W / 7 - 12,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
    color: T.maroon,
  },

  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    width: (SCREEN_W - 64) / 7,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 2,
  },
  calCellSelected: {
    backgroundColor: T.maroon,
    borderRadius: 12,
  },
  calCellToday: {
    borderWidth: 1.5,
    borderColor: T.gold,
    borderRadius: 12,
  },
  calCellText: { fontSize: 14, color: T.black },
  calCellTextSelected: { color: T.white, fontWeight: "800" },
  calCellTextToday: { color: T.maroon, fontWeight: "700" },
  calFestivalDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: T.gold,
    position: "absolute",
    bottom: 4,
  },

  // ── Settings ──────────────────────────────────────────────────────────
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: T.goldPale,
  },
  settingLabel: { fontSize: 14, fontWeight: "700", color: T.black },
  settingValue: { fontSize: 13, color: T.gray, maxWidth: 180 },
  settingHint: { fontSize: 11, color: T.gray, marginTop: 2 },
  settingCoords: {
    fontSize: 11,
    color: T.gray,
    textAlign: "center",
    marginTop: 10,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeFree: { backgroundColor: T.grayLight },
  badgePro: { backgroundColor: T.gold },
  badgeText: { fontSize: 12, fontWeight: "800", color: T.maroonDark },

  upgradeBtn: {
    backgroundColor: T.maroon,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: T.gold,
  },
  upgradeBtnText: {
    fontSize: 16,
    fontWeight: "800",
    color: T.gold,
  },
  upgradeBtnSub: {
    fontSize: 11,
    color: T.goldLight,
    marginTop: 2,
  },

  // ── Empty State ───────────────────────────────────────────────────────
  emptyState: { paddingVertical: 24, alignItems: "center" },
  emptyText: { fontSize: 14, color: T.gray },
});
