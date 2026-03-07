import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  Image,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import BackgroundVideo from "@/components/BackgroundVideo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { useUser } from "@/context/UserContext";
import { getDualPanchangam, getUpcomingFestivals } from "@/lib/PanchangEngine";
import Colors from "@/constants/colors";

// ── Assets ──────────────────────────────────────────────────────────────────
const HEADER_ART = require("@/assets/images/header_art.png");
const DIYA_ICON  = require("@/assets/images/diya_icon.png");

const VARA_DEITIES: Record<number, any> = {
  0: require("@/assets/images/sun_icon.png"),         // Aaditavaram – Surya
  1: require("@/assets/images/deity_monday.png"),     // Somavaram – Shiva
  2: require("@/assets/images/deity_tuesday.png"),    // Mangalavaram – Hanuman
  3: require("@/assets/images/deity_wednesday.png"),  // Budhavaram – Vishnu
  4: require("@/assets/images/deity_thursday.png"),   // Guruvaram – Brihaspati
  5: require("@/assets/images/deity_friday.png"),     // Sukravaram – Lakshmi
  6: require("@/assets/images/deity_saturday.png"),   // Shanivaram – Shani
};

// Vara deity names in Telugu (shown below icon)
const VARA_DEITY_NAMES: Record<number, string> = {
  0: "సూర్యుడు", 1: "శివుడు", 2: "హనుమంతుడు",
  3: "విష్ణువు",  4: "బృహస్పతి", 5: "లక్ష్మీదేవి",
  6: "శనిదేవుడు",
};

// Sky gradient presets per time-of-day
function getSkyTheme(nowHour: number, sunriseHour: number, sunsetHour: number) {
  const diff = nowHour - sunriseHour;
  const tillSet = sunsetHour - nowHour;
  if (nowHour < sunriseHour - 0.5)
    return { colors: ["#060820", "#18103A", "#2D1560"] as const, label: "ప్రాతఃకాలం", icon: "weather-night" };
  if (diff < 1.0)
    return { colors: ["#7B1B00", "#D44000", "#FFB347"] as const, label: "సూర్యోదయం", icon: "weather-sunset-up" };
  if (tillSet > 2)
    return { colors: ["#0A3060", "#1266A0", "#4A9FCC"] as const, label: "పగలు", icon: "weather-sunny" };
  if (tillSet > 0)
    return { colors: ["#7A1500", "#C23010", "#FF7030"] as const, label: "సాయంత్రం", icon: "weather-sunset-down" };
  return { colors: ["#0A0820", "#180830", "#2A1040"] as const, label: "రాత్రి", icon: "weather-night-partly-cloudy" };
}

// ── Moon Phase component ──────────────────────────────────────────────────
function MoonPhase({ tithiIdx }: { tithiIdx: number }) {
  const isShukla = tithiIdx < 15;
  // Shukla: tithi 0→14 = waxing, illumination 1/15→15/15
  // Krishna: tithi 15→29 = waning, illumination 14/15→0/15
  const illumination = isShukla ? (tithiIdx + 1) / 15 : (30 - tithiIdx - 1) / 15;
  const SIZE = 52;
  const glow = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 2200, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.6, duration: 2200, useNativeDriver: true }),
    ])).start();
  }, []);

  const isPurnima = tithiIdx === 14;
  const isAmavasya = tithiIdx === 29;

  // Shadow circle offset technique to create lunar phase shape
  // Shukla (waxing): shadow moves LEFT as moon fills (right side lit)
  // Krishna (waning): shadow moves RIGHT as moon empties (left side lit)
  const shadowLeft = isShukla
    ? -SIZE * illumination          // waxing: shadow retreats left
    : SIZE * illumination;          // waning: shadow advances right

  // Glow intensity proportional to illumination
  const glowRadius = 8 + illumination * 12;
  const moonColor = isPurnima ? "#FFFDE0" : isAmavasya ? "#1A1A2E" : "#E8E0C0";
  const glowColor = illumination > 0.6
    ? `rgba(255,255,220,${0.15 + illumination * 0.25})`
    : `rgba(180,180,160,0.1)`;

  const tithiLabel = isPurnima ? "పౌర్ణమి" : isAmavasya ? "అమావాస్య" : undefined;

  return (
    <View style={ms.wrap}>
      {/* Outer glow ring */}
      <Animated.View style={[ms.glowRing, {
        width: SIZE + glowRadius * 2, height: SIZE + glowRadius * 2,
        borderRadius: (SIZE + glowRadius * 2) / 2,
        backgroundColor: glowColor, opacity: glow,
      }]} />
      {/* Moon disc with phase shadow */}
      <View style={[ms.moon, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: moonColor }]}>
        {!isPurnima && (
          <View style={[ms.shadow, {
            width: SIZE, height: SIZE, borderRadius: SIZE / 2,
            left: shadowLeft,
            backgroundColor: isAmavasya ? moonColor : "#0D0822",
          }]} />
        )}
      </View>
      {tithiLabel && <Text style={ms.specialLabel}>{tithiLabel}</Text>}
    </View>
  );
}

const ms = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  glowRing: { position: "absolute" },
  moon: { overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,200,0.3)" },
  shadow: { position: "absolute", top: 0 },
  specialLabel: { fontFamily: "HindGuntur_700Bold", fontSize: 8, color: "rgba(255,255,180,0.8)", marginTop: 3, textAlign: "center" },
});

// ── Deity Icon with animated glow ─────────────────────────────────────────
function DeityIcon({ varaIndex }: { varaIndex: number }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 2000, useNativeDriver: true }),
    ])).start();
  }, []);
  return (
    <View style={ds.wrap}>
      <Animated.View style={[ds.glow, { transform: [{ scale: pulse }] }]} />
      <Image source={VARA_DEITIES[varaIndex]} style={ds.img} />
    </View>
  );
}

const ds = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  glow: {
    position: "absolute", width: 82, height: 82, borderRadius: 41,
    backgroundColor: "rgba(255,215,0,0.18)", borderWidth: 1, borderColor: "rgba(255,215,0,0.4)",
  },
  img: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, borderColor: "rgba(255,215,0,0.6)" },
});

// ── Sun/Sky panel ─────────────────────────────────────────────────────────
function DynamicSkyPanel({
  sunrise, sunset, sunriseHour, sunsetHour,
}: { sunrise: string; sunset: string; sunriseHour: number; sunsetHour: number }) {
  const nowHour = moment().hour() + moment().minute() / 60;
  const sky = getSkyTheme(nowHour, sunriseHour, sunsetHour);

  const rayAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.timing(rayAnim, { toValue: 1, duration: 8000, useNativeDriver: true })).start();
  }, []);
  const spin = rayAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const rayOpacity = rayAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 0.55, 0.25] });

  const isNight = sky.icon.includes("night");

  return (
    <LinearGradient colors={sky.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={sp.panel}>
      {/* Rotating ray burst */}
      {!isNight && (
        <Animated.View style={[sp.rayBurst, { opacity: rayOpacity, transform: [{ rotate: spin }] }]}>
          {[0, 45, 90, 135].map(deg => (
            <View key={deg} style={[sp.ray, { transform: [{ rotate: `${deg}deg` }] }]} />
          ))}
        </Animated.View>
      )}

      <View style={sp.content}>
        {/* Sunrise */}
        <View style={sp.sunItem}>
          <MaterialCommunityIcons name="weather-sunset-up" size={22} color="#FFC060" />
          <Text style={sp.sunLabel}>సూర్యోదయం</Text>
          <Text style={sp.sunTime}>{sunrise}</Text>
        </View>

        {/* Central sun/moon icon */}
        <View style={sp.center}>
          <MaterialCommunityIcons
            name={sky.icon as any}
            size={36}
            color={isNight ? "#C8C0FF" : "#FFD040"}
          />
          <Text style={sp.skyLabel}>{sky.label}</Text>
        </View>

        {/* Sunset */}
        <View style={sp.sunItem}>
          <MaterialCommunityIcons name="weather-sunset-down" size={22} color="#FF8040" />
          <Text style={sp.sunLabel}>సూర్యాస్తమయం</Text>
          <Text style={sp.sunTime}>{sunset}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const sp = StyleSheet.create({
  panel: {
    borderRadius: 12, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(212,175,55,0.3)",
    paddingVertical: 10,
  },
  rayBurst: {
    position: "absolute", alignSelf: "center",
    top: "50%", marginTop: -40, width: 80, height: 80,
    alignItems: "center", justifyContent: "center",
  },
  ray: {
    position: "absolute", width: 2, height: 80,
    backgroundColor: "rgba(255,220,100,0.6)", borderRadius: 1,
  },
  content: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  sunItem: { flex: 1, alignItems: "center", gap: 3 },
  sunLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,220,160,0.85)", textAlign: "center" },
  sunTime: { fontFamily: "Poppins_700Bold", fontSize: 14, color: "#FFE060" },
  center: { alignItems: "center", paddingHorizontal: 8, gap: 2 },
  skyLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,230,160,0.7)" },
});

// ── Helpers ───────────────────────────────────────────────────────────────
function GoldLine() {
  return (
    <View style={g.line}>
      <View style={g.bar} />
      <Text style={g.dot}>❖</Text>
      <View style={g.bar} />
    </View>
  );
}
const g = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", marginVertical: 4 },
  bar: { flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.35)" },
  dot: { fontSize: 10, color: "rgba(212,175,55,0.65)", marginHorizontal: 8 },
});

function LimbCell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={lc.cell}>
      <Text style={lc.lbl}>{label}</Text>
      <Text style={lc.val} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {sub ? <Text style={lc.sub} numberOfLines={1}>{sub}</Text> : null}
    </View>
  );
}
function VDiv() { return <View style={lc.vdiv} />; }
const lc = StyleSheet.create({
  cell: { flex: 1, alignItems: "center", paddingVertical: 7 },
  lbl: { fontFamily: "HindGuntur_700Bold", fontSize: 9, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.4, textAlign: "center" },
  val: { fontFamily: "Ramabhadra_400Regular", fontSize: 16, color: "#FFE97A", marginTop: 2, textAlign: "center" },
  sub: { fontFamily: "HindGuntur_400Regular", fontSize: 8, color: "rgba(255,200,100,0.55)", marginTop: 1, textAlign: "center" },
  vdiv: { width: 1, backgroundColor: "rgba(212,175,55,0.18)", alignSelf: "stretch" },
});

// ── Main Screen ───────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState<any>(null);
  const [nextFest, setNextFest] = useState<any>(null);
  const [isMuted, setIsMuted] = useState(true);
  const insets = useSafeAreaInsets();

  const loadData = useCallback(() => {
    if (!localObserver) return;
    const data = getDualPanchangam(new Date(), localObserver, homeObserver);
    setDualData(data);
    const fests = getUpcomingFestivals(1);
    setNextFest(fests[0] || null);
  }, [localObserver, homeObserver]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const loadPulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(loadPulse, { toValue: 1.1, duration: 1600, useNativeDriver: true }),
      Animated.timing(loadPulse, { toValue: 1, duration: 1600, useNativeDriver: true }),
    ])).start();
  }, []);

  if (loading || !dualData) {
    return (
      <View style={[s.screen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted />
        <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />
        <View style={s.loadWrap}>
          <Animated.Image
            source={VARA_DEITIES[new Date().getDay()]}
            style={[s.loadDeity, { transform: [{ scale: loadPulse }] }]}
          />
          <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 18 }} />
          <Text style={s.loadText}>పంచాంగం లెక్కిస్తోంది</Text>
        </View>
      </View>
    );
  }

  const { local } = dualData;
  const p = local.panchang;
  const ina = local.inauspicious;

  const sr = moment(p.sunrise, "hh:mm A");
  const ss = moment(p.sunset, "hh:mm A");
  const totalMin = ss.diff(sr, "minutes");
  const brahma = sr.clone().subtract(96, "minutes").format("h:mm A");
  const abhiS  = sr.clone().add(Math.floor(totalMin * 7 / 15), "minutes").format("h:mm A");
  const abhiE  = sr.clone().add(Math.ceil(totalMin * 8 / 15), "minutes").format("h:mm A");

  const srH = sr.hour() + sr.minute() / 60;
  const ssH = ss.hour() + ss.minute() / 60;

  const festDays = nextFest ? moment(nextFest.date).diff(moment().startOf("day"), "days") : null;
  const festLabel = festDays === 0 ? "ఈ రోజు!" : festDays === 1 ? "రేపు" : `${festDays} రోజులు`;

  const varaIdx = p.vara?.index ?? new Date().getDay();
  const tithiIdx: number = p.tithi?.index ?? 0;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />

      {/* ── Kalamkari header ── */}
      <View style={{ paddingTop: topPad }}>
        <ImageBackground source={HEADER_ART} style={s.headerArt} resizeMode="cover">
          <LinearGradient
            colors={["rgba(6,0,0,0.68)", "rgba(40,0,0,0.42)", "rgba(6,0,0,0.72)"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.headerOverlay}
          >
            <View style={s.headerRow}>
              <View>
                <Text style={s.headerTitle}>తెలుగు దర్శిని</Text>
                <Text style={s.headerSub}>Telugu Panchangam · {local.label}</Text>
              </View>
              <View style={s.headerRight}>
                <TouchableOpacity style={s.muteBtn} onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsMuted(m => !m);
                }}>
                  <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={15} color={Colors.gold} />
                </TouchableOpacity>
                <View style={s.dateBadge}>
                  <Text style={s.dateDay}>{moment().format("DD")}</Text>
                  <Text style={s.dateMon}>{moment().format("MMM").toUpperCase()}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </ImageBackground>
      </View>

      {/* ── Content panels ── */}
      <View style={[s.content, { paddingBottom: bottomPad + 4 }]}>

        {/* ── Vara panel: deity icon + name + moon phase ── */}
        <View style={s.varaPanel}>
          {/* Deity icon (left) */}
          <View style={s.varaLeft}>
            <DeityIcon varaIndex={varaIdx} />
            <Text style={s.deityName}>{VARA_DEITY_NAMES[varaIdx]}</Text>
          </View>

          {/* Vara info (right) */}
          <View style={s.varaRight}>
            <View style={s.varaTopRow}>
              <Text style={s.varaName}>{p.vara.name}</Text>
              <View style={s.pakshaPill}>
                <Text style={s.pakshaTxt}>{p.tithi.paksha}</Text>
              </View>
            </View>
            <Text style={s.varaDate}>
              {moment(p.date).format("DD MMMM YYYY")}
              {p.masam ? ` · ${p.masam}` : ""}
            </Text>
            {/* Moon phase */}
            <View style={s.moonRow}>
              <MoonPhase tithiIdx={tithiIdx} />
              <View style={s.moonInfo}>
                <Text style={s.moonTithiName}>{p.tithi.name}</Text>
                <Text style={s.moonPaksha}>{p.tithi.paksha}</Text>
                {p.tithi.endsAt !== "—" && (
                  <Text style={s.moonEndsAt}>{p.tithi.endsAt} వరకు</Text>
                )}
              </View>
            </View>
          </View>
        </View>

        <GoldLine />

        {/* ── Pancha Limbs 3×2 ── */}
        <View style={s.limbPanel}>
          <View style={s.limbRow}>
            <LimbCell label="నక్షత్రం" value={p.nakshatra.name}
              sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell label="యోగం" value={p.yoga.name}
              sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell label="కరణం" value={p.karana.name} />
          </View>
          <View style={s.limbHDiv} />
          <View style={s.limbRow}>
            <LimbCell label="తిథి" value={p.tithi.name}
              sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell label="వారం" value={p.vara.name} />
            <VDiv />
            <LimbCell label="మాసం" value={p.masam || "—"} />
          </View>
        </View>

        <GoldLine />

        {/* ── Dynamic sky / sun panel ── */}
        <DynamicSkyPanel
          sunrise={p.sunrise} sunset={p.sunset}
          sunriseHour={srH} sunsetHour={ssH}
        />

        <GoldLine />

        {/* ── Times panel ── */}
        <View style={s.timesPanel}>
          <Image source={DIYA_ICON} style={s.diyaIcon} />
          <View style={s.timesContent}>
            <Text style={s.timesHead}>శుభ సమయములు</Text>
            <View style={s.timesCells}>
              <View style={s.timeCell}>
                <Text style={s.tcLabel}>బ్రహ్మ ముహూర్తం</Text>
                <Text style={s.tcVal}>{brahma}</Text>
              </View>
              <View style={s.timeCell}>
                <Text style={s.tcLabel}>అభిజిత్</Text>
                <Text style={s.tcVal}>{abhiS}–{abhiE}</Text>
              </View>
            </View>
            <Text style={[s.timesHead, s.timesHeadD]}>అశుభ సమయములు</Text>
            <View style={s.timesCells}>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.tcLabel, s.tcLabelD]}>రాహు కాలం</Text>
                <Text style={[s.tcVal, s.tcValD]}>{ina.rahuKaalam.start}–{ina.rahuKaalam.end}</Text>
              </View>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.tcLabel, s.tcLabelD]}>యమగండం</Text>
                <Text style={[s.tcVal, s.tcValD]}>{ina.yamagandam.start}–{ina.yamagandam.end}</Text>
              </View>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.tcLabel, s.tcLabelD]}>గులిక కాలం</Text>
                <Text style={[s.tcVal, s.tcValD]}>{ina.gulikaKaal.start}–{ina.gulikaKaal.end}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Festival strip ── */}
        {nextFest && (
          <>
            <GoldLine />
            <View style={s.festPanel}>
              <MaterialCommunityIcons name="star-four-points" size={15} color={Colors.gold} />
              <Text style={s.festName} numberOfLines={1}>{nextFest.name}</Text>
              <View style={s.festBadge}>
                <Text style={s.festBadgeTxt}>{festLabel}</Text>
              </View>
            </View>
          </>
        )}

      </View>
    </View>
  );
}

const PANEL: any = {
  backgroundColor: "rgba(10,2,2,0.83)",
  borderWidth: 1,
  borderColor: "rgba(212,175,55,0.28)",
  borderRadius: 12,
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#050000" },
  dim: { backgroundColor: "rgba(0,0,0,0.50)" },

  loadWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadDeity: { width: 110, height: 110, borderRadius: 55, borderWidth: 2, borderColor: "rgba(255,215,0,0.5)" },
  loadText: { fontFamily: "Ramabhadra_400Regular", fontSize: 20, color: Colors.gold, marginTop: 16,
    textShadowColor: "rgba(255,215,0,0.7)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },

  /* Header */
  headerArt: { width: "100%", height: 90 },
  headerOverlay: { flex: 1, paddingHorizontal: 16, justifyContent: "center" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontFamily: "Ramabhadra_400Regular", fontSize: 26, color: "#FFD700",
    textShadowColor: "rgba(0,0,0,0.95)", textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 6 },
  headerSub: { fontFamily: "Poppins_400Regular", fontSize: 9, color: "rgba(255,235,150,0.85)", marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  muteBtn: { width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(212,175,55,0.5)",
    justifyContent: "center", alignItems: "center" },
  dateBadge: { width: 44, height: 44, borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.5)", borderWidth: 1.5, borderColor: Colors.gold,
    justifyContent: "center", alignItems: "center" },
  dateDay: { fontFamily: "Poppins_800ExtraBold", fontSize: 16, color: Colors.gold, lineHeight: 18 },
  dateMon: { fontFamily: "Poppins_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)" },

  /* Content */
  content: { flex: 1, paddingHorizontal: 10, paddingTop: 5, justifyContent: "space-between" },

  /* Vara panel */
  varaPanel: { ...PANEL, flexDirection: "row", paddingHorizontal: 12, paddingVertical: 10, gap: 12, alignItems: "flex-start" },
  varaLeft: { alignItems: "center", gap: 4 },
  deityName: { fontFamily: "HindGuntur_600SemiBold", fontSize: 8.5, color: "rgba(255,215,0,0.7)", textAlign: "center", maxWidth: 72 },
  varaRight: { flex: 1 },
  varaTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  varaName: { fontFamily: "Ramabhadra_400Regular", fontSize: 28, color: "#FFD700",
    textShadowColor: "rgba(255,215,0,0.35)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8, flex: 1 },
  pakshaPill: { backgroundColor: "rgba(212,175,55,0.18)", borderWidth: 1, borderColor: Colors.gold,
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  pakshaTxt: { fontFamily: "HindGuntur_600SemiBold", fontSize: 10, color: Colors.gold },
  varaDate: { fontFamily: "HindGuntur_600SemiBold", fontSize: 11.5, color: "rgba(255,220,150,0.8)", marginTop: 2 },
  moonRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  moonInfo: { flex: 1 },
  moonTithiName: { fontFamily: "Ramabhadra_400Regular", fontSize: 15, color: "#FFE97A" },
  moonPaksha: { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,200,120,0.7)", marginTop: 1 },
  moonEndsAt: { fontFamily: "HindGuntur_400Regular", fontSize: 8.5, color: "rgba(255,180,100,0.6)", marginTop: 2 },

  /* Limb panel */
  limbPanel: { ...PANEL, overflow: "hidden" },
  limbRow: { flexDirection: "row" },
  limbHDiv: { height: 1, backgroundColor: "rgba(212,175,55,0.18)", marginHorizontal: 10 },

  /* Times panel */
  timesPanel: { ...PANEL, flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8, gap: 10 },
  diyaIcon: { width: 50, height: 50, borderRadius: 8 },
  timesContent: { flex: 1 },
  timesHead: { fontFamily: "HindGuntur_700Bold", fontSize: 8.5, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 },
  timesHeadD: { color: "rgba(255,90,70,0.7)", marginTop: 5 },
  timesCells: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  timeCell: { backgroundColor: "rgba(212,175,55,0.1)", borderWidth: 1, borderColor: "rgba(212,175,55,0.28)",
    borderRadius: 7, paddingHorizontal: 6, paddingVertical: 4, alignItems: "center", minWidth: 74 },
  timeCellD: { backgroundColor: "rgba(160,20,20,0.15)", borderColor: "rgba(220,70,50,0.35)" },
  tcLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)", textTransform: "uppercase" },
  tcLabelD: { color: "rgba(255,130,110,0.8)" },
  tcVal: { fontFamily: "Poppins_600SemiBold", fontSize: 10.5, color: "#FFE060", marginTop: 1 },
  tcValD: { color: "#FF8070" },

  /* Festival */
  festPanel: { ...PANEL, flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: "rgba(25,8,0,0.88)", borderColor: "rgba(212,175,55,0.45)" },
  festName: { flex: 1, fontFamily: "HindGuntur_600SemiBold", fontSize: 14, color: "#FFE97A" },
  festBadge: { backgroundColor: Colors.maroon, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  festBadgeTxt: { fontFamily: "Poppins_600SemiBold", fontSize: 9.5, color: Colors.gold },
});
