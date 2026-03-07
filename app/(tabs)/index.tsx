import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image as ExpoImage } from "expo-image";
import { Svg, Circle, Path, Line, G, Ellipse } from "react-native-svg";
import BackgroundVideo from "@/components/BackgroundVideo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { useUser } from "@/context/UserContext";
import { getDualPanchangam, getUpcomingFestivals } from "@/lib/PanchangEngine";
import Colors from "@/constants/colors";

const HEADER_ART    = require("@/assets/images/header_art.png");
const DIYA_ICON     = require("@/assets/images/diya_icon.png");
const HEADER_BLURHASH = "LCA,GDMc00of~qWBofj[9FRjWBWB";
const DIYA_BLURHASH   = "LHF~k+WBMwt700WBj[j[~9j[j[j[";

// ── Font aliases — single source of truth ────────────────────────────────────
const F = {
  display:  "Ramabhadra_400Regular",
  te400:    "NotoSansTelugu_400Regular",
  te600:    "NotoSansTelugu_600SemiBold",
  te700:    "NotoSansTelugu_700Bold",
  ui400:    "Poppins_400Regular",
  ui600:    "Poppins_600SemiBold",
  ui700:    "Poppins_700Bold",
  ui800:    "Poppins_800ExtraBold",
};

// ── Vara deity data ───────────────────────────────────────────────────────────
const VARA_DATA: Record<number, {
  name: string; letter: string;
  colors: readonly [string, string, string];
  fg: string;
}> = {
  0: { name: "సూర్యుడు",    letter: "సూ", colors: ["#8C2800","#C84000","#E86020"] as const, fg: "#FFE8A0" },
  1: { name: "శివుడు",      letter: "శి", colors: ["#0C1860","#142888","#1E3CAA"] as const, fg: "#CCD8FF" },
  2: { name: "హనుమంతుడు",  letter: "హ",  colors: ["#680800","#980E00","#C82010"] as const, fg: "#FFD0B0" },
  3: { name: "విష్ణువు",    letter: "వి", colors: ["#093418","#105228","#186C38"] as const, fg: "#A8F0C0" },
  4: { name: "బృహస్పతి",   letter: "బృ", colors: ["#663000","#9C4800","#D06800"] as const, fg: "#FFE8A0" },
  5: { name: "లక్ష్మీదేవి",  letter: "ల",  colors: ["#5A0034","#8A0852","#BE1472"] as const, fg: "#FFD0EC" },
  6: { name: "శనిదేవుడు",   letter: "శ",  colors: ["#07070F","#101022","#181832"] as const, fg: "#98A8CC" },
};

// ── SVG deity symbol (14×14 viewBox inside the badge) ────────────────────────
function DeityBadgeSVG({ idx, color, bg }: { idx: number; color: string; bg: string }) {
  switch (idx) {
    case 0: // Sun — disc + 8 rays
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={2.4} fill={color} />
          {[0, 45, 90, 135].map(d => (
            <G key={d} transform={`rotate(${d} 7 7)`}>
              <Line x1={7} y1={0.6} x2={7} y2={3.0} stroke={color} strokeWidth={1.3} strokeLinecap="round" />
              <Line x1={7} y1={11.0} x2={7} y2={13.4} stroke={color} strokeWidth={1.3} strokeLinecap="round" />
            </G>
          ))}
        </Svg>
      );
    case 1: // Crescent — two-circle trick
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={5.8} cy={7} r={5.4} fill={color} />
          <Circle cx={8.0} cy={6.2} r={4.0} fill={bg} />
        </Svg>
      );
    case 2: // Gada mace — sphere on stick
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={4.2} r={3.0} fill={color} />
          <Path d="M 7 7.2 L 7 13.4" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );
    case 3: // Sudarshana Chakra — wheel + 8 spokes
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={5.6} fill="none" stroke={color} strokeWidth={1.0} />
          <Circle cx={7} cy={7} r={1.8} fill={color} />
          {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map(d => {
            const r = (d * Math.PI) / 180;
            return <Line key={d}
              x1={7 + 1.8 * Math.cos(r)} y1={7 + 1.8 * Math.sin(r)}
              x2={7 + 5.6 * Math.cos(r)} y2={7 + 5.6 * Math.sin(r)}
              stroke={color} strokeWidth={0.7} />;
          })}
        </Svg>
      );
    case 4: // Lotus 6-petal
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <G transform="translate(7 7)">
            {[0, 60, 120, 180, 240, 300].map(d => (
              <G key={d} transform={`rotate(${d})`}>
                <Ellipse cx={0} cy={-3.6} rx={1.3} ry={2.4} fill={color} opacity={0.9} />
              </G>
            ))}
            <Circle cx={0} cy={0} r={1.5} fill={color} />
          </G>
        </Svg>
      );
    case 5: // Lotus 8-petal (Lakshmi)
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <G transform="translate(7 7)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map(d => (
              <G key={d} transform={`rotate(${d})`}>
                <Ellipse cx={0} cy={-3.2} rx={1.1} ry={2.1} fill={color} opacity={0.72} />
              </G>
            ))}
            {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(d => (
              <G key={d} transform={`rotate(${d})`}>
                <Ellipse cx={0} cy={-1.8} rx={0.9} ry={1.5} fill={color} opacity={0.95} />
              </G>
            ))}
            <Circle cx={0} cy={0} r={1.4} fill={color} />
          </G>
        </Svg>
      );
    case 6: // Ringed planet (Shani)
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={3.2} fill={color} />
          <Ellipse cx={7} cy={7} rx={6.2} ry={2.0} fill="none" stroke={color} strokeWidth={1.0}
            transform="rotate(-22 7 7)" />
        </Svg>
      );
    default:
      return <Svg width={14} height={14} viewBox="0 0 14 14"><Circle cx={7} cy={7} r={5} fill={color} /></Svg>;
  }
}

// ── Deity icon — 48px, crisp, no glow ring ───────────────────────────────────
function VaraDeityIcon({ idx, size = 48 }: { idx: number; size?: number }) {
  const d = VARA_DATA[idx] ?? VARA_DATA[0];
  return (
    <LinearGradient colors={d.colors} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }}
      style={[di.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      {/* Fine inner border ring */}
      <View style={[di.ring, { width: size - 8, height: size - 8, borderRadius: (size - 8) / 2, borderColor: d.fg + "35" }]} />
      {/* Telugu letter */}
      <Text style={[di.letter, { color: d.fg, fontSize: size * 0.34 }]}
        allowFontScaling={false}>{d.letter}</Text>
      {/* SVG symbol badge */}
      <View style={[di.badge, { backgroundColor: d.colors[0] + "D8", borderColor: d.fg + "50" }]}>
        <DeityBadgeSVG idx={idx} color={d.fg} bg={d.colors[0]} />
      </View>
    </LinearGradient>
  );
}

const di = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", overflow: "hidden",
            borderWidth: 1.5, borderColor: "rgba(212,175,55,0.55)" },
  ring:   { position: "absolute", borderWidth: 1, backgroundColor: "transparent" },
  letter: { fontFamily: F.te700, textAlign: "center", includeFontPadding: false,
            textShadowColor: "rgba(0,0,0,0.7)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  badge:  { position: "absolute", bottom: 3, right: 3, width: 18, height: 18, borderRadius: 9,
            alignItems: "center", justifyContent: "center", borderWidth: 0.5 },
});

// ── Tiny inline moon phase ────────────────────────────────────────────────────
function TinyMoon({ tithiIdx }: { tithiIdx: number }) {
  const SIZE = 24;
  const isShukla = tithiIdx < 15;
  const illum = isShukla ? (tithiIdx + 1) / 15 : (30 - tithiIdx - 1) / 15;
  const shadowL = isShukla ? -SIZE * illum : SIZE * illum;
  const moonBg = tithiIdx === 14 ? "#FFF8D0" : tithiIdx === 29 ? "#14142A" : "#D5C9B8";
  return (
    <View style={[tm.disc, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: moonBg }]}>
      {tithiIdx !== 14 && (
        <View style={[tm.shadow, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, left: shadowL }]} />
      )}
    </View>
  );
}
const tm = StyleSheet.create({
  disc:   { overflow: "hidden", borderWidth: 0.5, borderColor: "rgba(255,255,180,0.35)" },
  shadow: { position: "absolute", top: 0, backgroundColor: "#0C0C22" },
});

// ── Animated sky sun ─────────────────────────────────────────────────────────
function AnimatedSunIcon({ size = 46, night = false }: { size?: number; night?: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const gl   = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, useNativeDriver: true })).start();
    Animated.loop(Animated.sequence([
      Animated.timing(gl, { toValue: 1,   duration: 2400, useNativeDriver: true }),
      Animated.timing(gl, { toValue: 0.5, duration: 2400, useNativeDriver: true }),
    ])).start();
  }, []);
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  if (night) return <MaterialCommunityIcons name="weather-night" size={size * 0.75} color="#B8C8F0" />;
  return (
    <View style={{ width: size + 14, height: size + 14, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={{ position: "absolute", width: size + 14, height: size + 14,
        borderRadius: (size + 14) / 2, opacity: gl, transform: [{ rotate: rot }],
        alignItems: "center", justifyContent: "flex-start" }}>
        {[0, 30, 60, 90, 120, 150].map(d => (
          <View key={d} style={{ position: "absolute", width: 1.8, height: (size + 14) / 2,
            backgroundColor: "rgba(255,200,50,0.75)", borderRadius: 1, top: 0,
            transform: [{ rotate: `${d}deg` }, { translateY: -(size + 14) / 4 }] }} />
        ))}
      </Animated.View>
      <Animated.View style={{ position: "absolute", width: size, height: size, borderRadius: size / 2,
        overflow: "hidden", opacity: gl }}>
        <LinearGradient colors={["#FFE040","#FF8800"]} style={{ flex: 1, borderRadius: size / 2 }} />
      </Animated.View>
    </View>
  );
}

// ── Sky panel ─────────────────────────────────────────────────────────────────
function getSky(h: number, sr: number, ss: number) {
  if (h < sr - 0.5) return { c: ["#040712","#0C1638","#16224E"] as const, lbl: "ప్రాతఃకాలం", night: true };
  if (h < sr + 1)   return { c: ["#601400","#B83000","#F07020"] as const, lbl: "సూర్యోదయం",  night: false };
  if (h < ss - 2)   return { c: ["#061C48","#0C3C7C","#105EA0"] as const, lbl: "పగలు",        night: false };
  if (h < ss)       return { c: ["#601000","#A82400","#E84018"] as const, lbl: "సాయంత్రం",   night: false };
  return                   { c: ["#050510","#0E0E34","#181848"] as const, lbl: "రాత్రి",       night: true };
}

function SkyPanel({ sunrise, sunset, srH, ssH }: { sunrise: string; sunset: string; srH: number; ssH: number }) {
  const now = moment().hour() + moment().minute() / 60;
  const sky = getSky(now, srH, ssH);
  return (
    <LinearGradient colors={sky.c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[PANEL, { paddingVertical: 6 }]}>
      <View style={sk.row}>
        <View style={sk.col}>
          <MaterialCommunityIcons name="weather-sunset-up" size={18} color="#FFB84A" />
          <Text style={sk.lbl}>సూర్యోదయం</Text>
          <Text style={sk.val}>{sunrise}</Text>
        </View>
        <View style={sk.mid}>
          <AnimatedSunIcon size={40} night={sky.night} />
          <Text style={sk.skyLbl}>{sky.lbl}</Text>
        </View>
        <View style={sk.col}>
          <MaterialCommunityIcons name="weather-sunset-down" size={18} color="#FF7040" />
          <Text style={sk.lbl}>సూర్యాస్తమయం</Text>
          <Text style={sk.val}>{sunset}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}
const sk = StyleSheet.create({
  row:    { flexDirection: "row", alignItems: "center", paddingHorizontal: 8 },
  col:    { flex: 1, alignItems: "center", gap: 2 },
  lbl:    { fontFamily: F.te600, fontSize: 9, color: "rgba(255,215,150,0.85)", textAlign: "center",
            includeFontPadding: false, lineHeight: 12 },
  val:    { fontFamily: F.ui700, fontSize: 14, color: "#FFE058", includeFontPadding: false },
  mid:    { alignItems: "center", gap: 1, paddingHorizontal: 4 },
  skyLbl: { fontFamily: F.te600, fontSize: 9, color: "rgba(255,225,150,0.65)", includeFontPadding: false, lineHeight: 12 },
});

// ── Shared ────────────────────────────────────────────────────────────────────
const PANEL_BASE = {
  backgroundColor: "rgba(8,2,2,0.87)",
  borderWidth: 1,
  borderColor: "rgba(212,175,55,0.25)",
  borderRadius: 10,
};
const PANEL = PANEL_BASE as any;

function GoldDivider() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 3 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.28)" }} />
      <Text style={{ fontSize: 9, color: "rgba(212,175,55,0.55)", marginHorizontal: 7 }}>❖</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.28)" }} />
    </View>
  );
}

function LimbCell({ lbl, val, sub }: { lbl: string; val: string; sub?: string }) {
  return (
    <View style={lc.cell}>
      <Text style={lc.lbl}>{lbl}</Text>
      <Text style={lc.val} numberOfLines={1} adjustsFontSizeToFit>{val}</Text>
      {sub ? <Text style={lc.sub}>{sub}</Text> : null}
    </View>
  );
}
function VDiv() { return <View style={{ width: 1, backgroundColor: "rgba(212,175,55,0.16)", alignSelf: "stretch" }} />; }
const lc = StyleSheet.create({
  cell: { flex: 1, alignItems: "center", paddingVertical: 6 },
  lbl:  { fontFamily: F.te600, fontSize: 8.5, color: "rgba(255,215,0,0.55)", letterSpacing: 0.2,
          includeFontPadding: false, lineHeight: 11, textAlign: "center" },
  val:  { fontFamily: F.display, fontSize: 15, color: "#FFE870", marginTop: 1,
          includeFontPadding: false, textAlign: "center" },
  sub:  { fontFamily: F.te400, fontSize: 8, color: "rgba(255,195,90,0.5)", marginTop: 1,
          includeFontPadding: false, lineHeight: 10, textAlign: "center" },
});

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState<any>(null);
  const [nextFest, setNextFest] = useState<any>(null);
  const [isMuted, setIsMuted]   = useState(true);
  const insets  = useSafeAreaInsets();

  const loadData = useCallback(() => {
    if (!localObserver) return;
    const data = getDualPanchangam(new Date(), localObserver, homeObserver);
    setDualData(data);
    setNextFest((getUpcomingFestivals(1) || [])[0] || null);
  }, [localObserver, homeObserver]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad    = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.06, duration: 1500, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,    duration: 1500, useNativeDriver: true }),
    ])).start();
  }, []);

  if (loading || !dualData) {
    return (
      <View style={[s.screen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted />
        <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />
        <View style={s.loadWrap}>
          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <VaraDeityIcon idx={new Date().getDay()} size={64} />
          </Animated.View>
          <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 18 }} />
          <Text style={s.loadTxt}>పంచాంగం లెక్కిస్తోంది</Text>
        </View>
      </View>
    );
  }

  const { local } = dualData;
  const p   = local.panchang;
  const ina = local.inauspicious;

  const srMom  = moment(p.sunrise, "hh:mm A");
  const ssMom  = moment(p.sunset,  "hh:mm A");
  const totMin = ssMom.diff(srMom, "minutes");
  const brahma = srMom.clone().subtract(96, "minutes").format("h:mm A");
  const abhiS  = srMom.clone().add(Math.floor(totMin * 7 / 15), "minutes").format("h:mm A");
  const abhiE  = srMom.clone().add(Math.ceil(totMin  * 8 / 15), "minutes").format("h:mm A");
  const srH    = srMom.hour() + srMom.minute() / 60;
  const ssH    = ssMom.hour() + ssMom.minute() / 60;

  const festDays  = nextFest ? moment(nextFest.date).diff(moment().startOf("day"), "days") : null;
  const festLabel = festDays === 0 ? "ఈ రోజు!" : festDays === 1 ? "రేపు" : `${festDays} రోజులు`;

  const varaIdx:  number = p.vara?.index  ?? new Date().getDay();
  const tithiIdx: number = p.tithi?.index ?? 0;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />

      {/* ── Kalamkari header ── */}
      <View style={{ paddingTop: topPad }}>
        <View style={s.headerArt}>
          <ExpoImage source={HEADER_ART} placeholder={{ blurhash: HEADER_BLURHASH }}
            contentFit="cover" transition={250} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={["rgba(4,0,0,0.74)","rgba(36,0,0,0.36)","rgba(4,0,0,0.78)"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.headerOverlay}>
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
                  <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={14} color={Colors.gold} />
                </TouchableOpacity>
                <View style={s.dateBadge}>
                  <Text style={s.dateDay}>{moment().format("DD")}</Text>
                  <Text style={s.dateMon}>{moment().format("MMM").toUpperCase()}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* ── Content panels ── */}
      <View style={[s.content, { paddingBottom: bottomPad + 2 }]}>

        {/* ── Vara / Tithi card ── */}
        <View style={[PANEL, s.varaCard]}>
          {/* Row 1: icon + vara name + paksha pill */}
          <View style={s.varaRow1}>
            <VaraDeityIcon idx={varaIdx} size={52} />
            <View style={s.varaMid}>
              <Text style={s.varaName} allowFontScaling={false}>{p.vara.name}</Text>
              <Text style={s.deityName} allowFontScaling={false}>{VARA_DATA[varaIdx]?.name}</Text>
            </View>
            <View style={s.pakshaPill}>
              <Text style={s.pakshaTxt} allowFontScaling={false}>{p.tithi.paksha}</Text>
            </View>
          </View>

          {/* Thin gold separator */}
          <View style={s.miniDiv} />

          {/* Row 2: date + masam */}
          <Text style={s.dateRow} allowFontScaling={false}>
            {moment(p.date).format("DD MMMM YYYY")}
            {p.masam ? <Text style={s.masamTxt}>  ·  {p.masam}</Text> : null}
          </Text>

          {/* Row 3: tiny moon + tithi name + end time */}
          <View style={s.tithiRow}>
            <TinyMoon tithiIdx={tithiIdx} />
            <Text style={s.tithiName} allowFontScaling={false}>{p.tithi.name}</Text>
            {p.tithi.endsAt !== "—" && (
              <Text style={s.tithiEnd} allowFontScaling={false}>{p.tithi.endsAt} వరకు</Text>
            )}
          </View>
        </View>

        <GoldDivider />

        {/* ── Pancha limbs 3×2 ── */}
        <View style={[PANEL, s.limbPanel]}>
          <View style={s.limbRow}>
            <LimbCell lbl="నక్షత్రం" val={p.nakshatra.name}
              sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell lbl="యోగం" val={p.yoga.name}
              sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell lbl="కరణం" val={p.karana.name} />
          </View>
          <View style={s.hDiv} />
          <View style={s.limbRow}>
            <LimbCell lbl="తిథి" val={p.tithi.name}
              sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell lbl="వారం" val={p.vara.name} />
            <VDiv />
            <LimbCell lbl="మాసం" val={p.masam || "—"} />
          </View>
        </View>

        <GoldDivider />

        {/* ── Sky panel ── */}
        <SkyPanel sunrise={p.sunrise} sunset={p.sunset} srH={srH} ssH={ssH} />

        <GoldDivider />

        {/* ── Times panel ── */}
        <View style={[PANEL, s.timesPanel]}>
          <ExpoImage source={DIYA_ICON} placeholder={{ blurhash: DIYA_BLURHASH }}
            contentFit="contain" transition={200} style={s.diyaImg} />
          <View style={{ flex: 1 }}>
            {/* Auspicious */}
            <Text style={s.timesHd}>శుభ సమయములు</Text>
            <View style={s.timeCells}>
              {[
                { lbl: "బ్రహ్మ ముహూర్తం", val: brahma },
                { lbl: "అభిజిత్",         val: `${abhiS}–${abhiE}` },
              ].map(({ lbl, val }) => (
                <View key={lbl} style={s.timeChip}>
                  <Text style={s.chipLbl}>{lbl}</Text>
                  <Text style={s.chipVal}>{val}</Text>
                </View>
              ))}
            </View>
            {/* Inauspicious */}
            <Text style={[s.timesHd, s.timesHdBad]}>అశుభ సమయములు</Text>
            <View style={s.timeCells}>
              {[
                { lbl: "రాహు కాలం",    val: `${ina.rahuKaalam.start}–${ina.rahuKaalam.end}` },
                { lbl: "యమగండం",      val: `${ina.yamagandam.start}–${ina.yamagandam.end}` },
                { lbl: "గులిక కాలం",  val: `${ina.gulikaKaal.start}–${ina.gulikaKaal.end}` },
              ].map(({ lbl, val }) => (
                <View key={lbl} style={[s.timeChip, s.timeChipBad]}>
                  <Text style={[s.chipLbl, s.chipLblBad]}>{lbl}</Text>
                  <Text style={[s.chipVal, s.chipValBad]}>{val}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── Festival strip ── */}
        {nextFest && (
          <>
            <GoldDivider />
            <View style={[PANEL, s.festPanel]}>
              <MaterialCommunityIcons name="star-four-points" size={13} color={Colors.gold} />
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

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:   { flex: 1, backgroundColor: "#040000" },
  dim:      { backgroundColor: "rgba(0,0,0,0.48)" },
  loadWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadTxt:  { fontFamily: F.display, fontSize: 19, color: Colors.gold, marginTop: 16,
              textShadowColor: "rgba(255,215,0,0.6)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10,
              includeFontPadding: false },

  headerArt:     { width: "100%", height: 86, overflow: "hidden" },
  headerOverlay: { flex: 1, paddingHorizontal: 14, justifyContent: "center" },
  headerRow:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle:   { fontFamily: F.display, fontSize: 25, color: "#FFD700", includeFontPadding: false,
                   textShadowColor: "rgba(0,0,0,0.95)", textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 5 },
  headerSub:     { fontFamily: F.ui400, fontSize: 9, color: "rgba(255,230,140,0.82)", marginTop: 0 },
  headerRight:   { flexDirection: "row", alignItems: "center", gap: 7 },
  muteBtn:       { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.5)",
                   borderWidth: 1, borderColor: "rgba(212,175,55,0.45)", justifyContent: "center", alignItems: "center" },
  dateBadge:     { width: 42, height: 42, borderRadius: 9, backgroundColor: "rgba(0,0,0,0.5)",
                   borderWidth: 1.5, borderColor: Colors.gold, justifyContent: "center", alignItems: "center" },
  dateDay:       { fontFamily: F.ui800, fontSize: 15, color: Colors.gold, lineHeight: 17 },
  dateMon:       { fontFamily: F.ui600, fontSize: 8, color: "rgba(255,215,0,0.65)" },

  content:  { flex: 1, paddingHorizontal: 9, paddingTop: 4, justifyContent: "space-between" },

  // ── Vara card
  varaCard: { paddingHorizontal: 11, paddingVertical: 9 },
  varaRow1: { flexDirection: "row", alignItems: "center", gap: 10 },
  varaMid:  { flex: 1 },
  varaName: { fontFamily: F.display, fontSize: 27, color: "#FFD700", includeFontPadding: false, lineHeight: 30,
              textShadowColor: "rgba(212,175,55,0.3)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 },
  deityName:{ fontFamily: F.te400, fontSize: 10, color: "rgba(255,210,150,0.72)", includeFontPadding: false, lineHeight: 13 },
  pakshaPill:{ backgroundColor: "rgba(212,175,55,0.16)", borderWidth: 1, borderColor: "rgba(212,175,55,0.55)",
               borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, alignSelf: "flex-start" },
  pakshaTxt: { fontFamily: F.te600, fontSize: 10, color: Colors.gold, includeFontPadding: false, lineHeight: 13 },
  miniDiv:   { height: 1, backgroundColor: "rgba(212,175,55,0.16)", marginVertical: 6 },
  dateRow:   { fontFamily: F.te600, fontSize: 11.5, color: "rgba(255,215,150,0.78)",
               includeFontPadding: false, lineHeight: 14, marginBottom: 5 },
  masamTxt:  { fontFamily: F.te400, fontSize: 11, color: "rgba(255,195,120,0.65)" },
  tithiRow:  { flexDirection: "row", alignItems: "center", gap: 8 },
  tithiName: { fontFamily: F.te600, fontSize: 14, color: "#FFE870", includeFontPadding: false, lineHeight: 17 },
  tithiEnd:  { fontFamily: F.te400, fontSize: 9.5, color: "rgba(255,185,100,0.6)", includeFontPadding: false, lineHeight: 12 },

  // ── Limb panel
  limbPanel: { overflow: "hidden" },
  limbRow:   { flexDirection: "row" },
  hDiv:      { height: 1, backgroundColor: "rgba(212,175,55,0.15)", marginHorizontal: 8 },

  // ── Times panel
  timesPanel: { flexDirection: "row", paddingHorizontal: 9, paddingVertical: 8, gap: 8, alignItems: "flex-start" },
  diyaImg:    { width: 44, height: 44, borderRadius: 7, marginTop: 2 },
  timesHd:    { fontFamily: F.te700, fontSize: 8, color: "rgba(255,215,0,0.55)",
                letterSpacing: 0.5, marginBottom: 4, includeFontPadding: false, lineHeight: 11 },
  timesHdBad: { color: "rgba(255,85,65,0.65)", marginTop: 5 },
  timeCells:  { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  timeChip:   { backgroundColor: "rgba(212,175,55,0.09)", borderWidth: 1, borderColor: "rgba(212,175,55,0.26)",
                borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4, alignItems: "center", minWidth: 72 },
  timeChipBad:{ backgroundColor: "rgba(150,15,15,0.14)", borderColor: "rgba(210,65,45,0.32)" },
  chipLbl:    { fontFamily: F.te600, fontSize: 7.5, color: "rgba(255,215,0,0.65)",
                includeFontPadding: false, lineHeight: 10, textAlign: "center" },
  chipLblBad: { color: "rgba(255,120,100,0.75)" },
  chipVal:    { fontFamily: F.ui600, fontSize: 10, color: "#FFE050", marginTop: 1 },
  chipValBad: { color: "#FF8068" },

  // ── Festival
  festPanel:    { flexDirection: "row", alignItems: "center", gap: 8,
                  paddingHorizontal: 11, paddingVertical: 7,
                  backgroundColor: "rgba(22,6,0,0.92)", borderColor: "rgba(212,175,55,0.40)" },
  festName:     { flex: 1, fontFamily: F.te600, fontSize: 13.5, color: "#FFE870",
                  includeFontPadding: false, lineHeight: 17 },
  festBadge:    { backgroundColor: Colors.maroon, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 3 },
  festBadgeTxt: { fontFamily: F.ui600, fontSize: 9, color: Colors.gold },
});
