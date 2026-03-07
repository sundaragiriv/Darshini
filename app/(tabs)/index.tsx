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

const HEADER_ART = require("@/assets/images/header_art.png");
const DIYA_ICON  = require("@/assets/images/diya_icon.png");

// BlurHash placeholders — warm maroon for header, amber for diya
const HEADER_BLURHASH = "LCA,GDMc00of~qWBofj[9FRjWBWB";
const DIYA_BLURHASH   = "LHF~k+WBMwt700WBj[j[~9j[j[j[";

// ── Vara deity data ──────────────────────────────────────────────────────────
const VARA_DATA: Record<number, {
  name: string; letter: string;
  colors: readonly [string, string, string];
  textColor: string;
}> = {
  0: { name: "సూర్యుడు",    letter: "సూ", colors: ["#A83000","#D95000","#FF9020"] as const, textColor: "#FFE8A0" },
  1: { name: "శివుడు",      letter: "శి", colors: ["#0D1B6E","#1A2E9A","#2C46C4"] as const, textColor: "#D8E4FF" },
  2: { name: "హనుమంతుడు",  letter: "హ",  colors: ["#7A0A00","#B01000","#E03010"] as const, textColor: "#FFD0B0" },
  3: { name: "విష్ణువు",    letter: "వి", colors: ["#0A3D20","#14642E","#1E8C40"] as const, textColor: "#B8FFD0" },
  4: { name: "బృహస్పతి",   letter: "బృ", colors: ["#7A3800","#B86000","#F09000"] as const, textColor: "#FFF0B0" },
  5: { name: "లక్ష్మీదేవి",  letter: "ల",  colors: ["#6B0040","#A0105C","#D4207A"] as const, textColor: "#FFD8F0" },
  6: { name: "శనిదేవుడు",   letter: "శ",  colors: ["#080814","#14142A","#202040"] as const, textColor: "#A8B4D4" },
};

// ── SVG deity badge symbols (14×14 viewBox) ──────────────────────────────────
// Each returns JSX inside a <Svg width={14} height={14} viewBox="0 0 14 14">
function DeityBadgeSVG({ varaIndex, color }: { varaIndex: number; color: string }) {
  const bgColor = VARA_DATA[varaIndex]?.colors[0] ?? "#000";

  switch (varaIndex) {
    // 0 – Sun (Surya): center disc + 8 rays
    case 0:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={2.5} fill={color} />
          {[0, 45, 90, 135].map(deg => (
            <G key={deg} transform={`rotate(${deg} 7 7)`}>
              <Line x1={7} y1={0.5} x2={7} y2={3.2} stroke={color} strokeWidth={1.3} strokeLinecap="round" />
              <Line x1={7} y1={10.8} x2={7} y2={13.5} stroke={color} strokeWidth={1.3} strokeLinecap="round" />
            </G>
          ))}
        </Svg>
      );

    // 1 – Crescent Moon (Shiva): large circle with offset disc overlap = crescent
    case 1:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={6} cy={7} r={5.5} fill={color} />
          <Circle cx={8.2} cy={6} r={4.2} fill={bgColor} />
        </Svg>
      );

    // 2 – Gada / Mace (Hanuman): sphere on a stick
    case 2:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={4.5} r={3.2} fill={color} />
          <Path d="M 7 7.7 L 7 13.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );

    // 3 – Sudarshana Chakra (Vishnu): outer ring + hub + 8 spokes
    case 3:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={5.8} fill="none" stroke={color} strokeWidth={1} />
          <Circle cx={7} cy={7} r={2} fill={color} />
          {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <Line
                key={deg}
                x1={7 + 2 * Math.cos(rad)} y1={7 + 2 * Math.sin(rad)}
                x2={7 + 5.8 * Math.cos(rad)} y2={7 + 5.8 * Math.sin(rad)}
                stroke={color} strokeWidth={0.8}
              />
            );
          })}
        </Svg>
      );

    // 4 – Lotus (Brihaspati / Guru): 6-petal mandala
    case 4:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <G transform="translate(7 7)">
            {[0, 60, 120, 180, 240, 300].map(deg => (
              <G key={deg} transform={`rotate(${deg})`}>
                <Ellipse cx={0} cy={-3.8} rx={1.4} ry={2.6} fill={color} opacity={0.9} />
              </G>
            ))}
            <Circle cx={0} cy={0} r={1.6} fill={color} />
          </G>
        </Svg>
      );

    // 5 – Blooming Lotus (Lakshmi): 8-petal, two rings
    case 5:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <G transform="translate(7 7)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
              <G key={deg} transform={`rotate(${deg})`}>
                <Ellipse cx={0} cy={-3.5} rx={1.1} ry={2.2} fill={color} opacity={0.7} />
              </G>
            ))}
            {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(deg => (
              <G key={deg} transform={`rotate(${deg})`}>
                <Ellipse cx={0} cy={-2} rx={0.9} ry={1.6} fill={color} opacity={0.95} />
              </G>
            ))}
            <Circle cx={0} cy={0} r={1.5} fill={color} />
          </G>
        </Svg>
      );

    // 6 – Ringed Planet (Shani / Saturn)
    case 6:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={3.5} fill={color} />
          <Ellipse
            cx={7} cy={7} rx={6.5} ry={2.2}
            fill="none" stroke={color} strokeWidth={1.1}
            transform="rotate(-22 7 7)"
          />
        </Svg>
      );

    default:
      return (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={5} fill={color} />
        </Svg>
      );
  }
}

// ── Code-drawn Deity Icon ─────────────────────────────────────────────────────
function VaraDeityIcon({ varaIndex }: { varaIndex: number }) {
  const d = VARA_DATA[varaIndex] ?? VARA_DATA[0];
  const pulse = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1,   duration: 2200, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.7, duration: 2200, useNativeDriver: true }),
    ])).start();
  }, []);

  return (
    <View style={di.wrap}>
      {/* Animated glow halo */}
      <Animated.View style={[di.glow, { opacity: pulse, borderColor: d.textColor + "60" }]} />

      {/* Main circular body */}
      <LinearGradient colors={d.colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={di.circle}>
        <View style={[di.innerRing, { borderColor: d.textColor + "40" }]} />
        <Text style={[di.letter, { color: d.textColor }]}>{d.letter}</Text>

        {/* SVG symbol badge */}
        <View style={[di.badge, { backgroundColor: d.colors[0] + "CC" }]}>
          <DeityBadgeSVG varaIndex={varaIndex} color={d.textColor} />
        </View>
      </LinearGradient>
    </View>
  );
}

const di = StyleSheet.create({
  wrap:      { alignItems: "center", justifyContent: "center" },
  glow:      { position: "absolute", width: 84, height: 84, borderRadius: 42, borderWidth: 1.5, backgroundColor: "transparent" },
  circle:    { width: 68, height: 68, borderRadius: 34, overflow: "hidden", alignItems: "center", justifyContent: "center",
               borderWidth: 1.5, borderColor: "rgba(255,215,0,0.5)" },
  innerRing: { position: "absolute", width: 60, height: 60, borderRadius: 30, borderWidth: 1, backgroundColor: "transparent" },
  letter:    { fontFamily: "HindGuntur_700Bold", fontSize: 22, textAlign: "center", includeFontPadding: false,
               textShadowColor: "rgba(0,0,0,0.6)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  badge:     { position: "absolute", bottom: 4, right: 4, width: 18, height: 18, borderRadius: 9,
               alignItems: "center", justifyContent: "center", borderWidth: 0.5, borderColor: "rgba(255,255,255,0.3)" },
});

// ── Animated Sun (sky panel) ──────────────────────────────────────────────────
function AnimatedSunIcon({ size = 56, nightMode = false }: { size?: number; nightMode?: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.loop(Animated.timing(spin, { toValue: 1, duration: 12000, useNativeDriver: true })).start();
    Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 2000, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.5, duration: 2000, useNativeDriver: true }),
    ])).start();
  }, []);

  const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  if (nightMode) {
    return (
      <View style={[su.wrap, { width: size, height: size }]}>
        <MaterialCommunityIcons name="weather-night" size={size * 0.7} color="#C8D4FF" />
      </View>
    );
  }

  return (
    <View style={[su.wrap, { width: size + 16, height: size + 16 }]}>
      <Animated.View style={[su.rays, { width: size + 16, height: size + 16, borderRadius: (size + 16) / 2,
        opacity: glow, transform: [{ rotate: rotation }] }]}>
        {[0, 30, 60, 90, 120, 150].map(deg => (
          <View key={deg} style={[su.ray, { height: (size + 16) / 2,
            transform: [{ rotate: `${deg}deg` }, { translateY: -(size + 16) / 4 }] }]} />
        ))}
      </Animated.View>
      <Animated.View style={[su.disc, { width: size, height: size, borderRadius: size / 2, opacity: glow }]}>
        <LinearGradient colors={["#FFE040", "#FF9000"]} style={{ flex: 1, borderRadius: size / 2 }} />
      </Animated.View>
    </View>
  );
}

const su = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  rays: { position: "absolute", alignItems: "center", justifyContent: "flex-start" },
  ray:  { position: "absolute", width: 2, backgroundColor: "rgba(255,200,50,0.7)", borderRadius: 1, top: 0 },
  disc: { position: "absolute", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,240,100,0.6)" },
});

// ── Moon Phase ───────────────────────────────────────────────────────────────
function MoonPhase({ tithiIdx }: { tithiIdx: number }) {
  const isShukla     = tithiIdx < 15;
  const illumination = isShukla ? (tithiIdx + 1) / 15 : (30 - tithiIdx - 1) / 15;
  const SIZE         = 52;
  const glow         = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1,   duration: 2400, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.6, duration: 2400, useNativeDriver: true }),
    ])).start();
  }, []);

  const isPurnima  = tithiIdx === 14;
  const isAmavasya = tithiIdx === 29;
  const shadowLeft = isShukla ? -SIZE * illumination : SIZE * illumination;
  const glowAlpha  = 0.12 + illumination * 0.25;
  const moonColor  = isPurnima ? "#FFFDE0" : isAmavasya ? "#1A1A2E" : "#E0D8C0";

  return (
    <View style={mo.wrap}>
      <Animated.View style={[mo.halo, {
        width: SIZE + 20, height: SIZE + 20, borderRadius: (SIZE + 20) / 2,
        backgroundColor: `rgba(255,255,200,${glowAlpha})`, opacity: glow,
      }]} />
      <View style={[mo.disc, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: moonColor }]}>
        {!isPurnima && (
          <View style={[mo.shadow, { width: SIZE, height: SIZE, borderRadius: SIZE / 2,
            left: shadowLeft, backgroundColor: "#080820" }]} />
        )}
      </View>
      {isPurnima  && <Text style={mo.label}>పౌర్ణమి</Text>}
      {isAmavasya && <Text style={mo.label}>అమావాస్య</Text>}
    </View>
  );
}

const mo = StyleSheet.create({
  wrap:   { alignItems: "center" },
  halo:   { position: "absolute" },
  disc:   { overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,200,0.3)" },
  shadow: { position: "absolute", top: 0 },
  label:  { fontFamily: "HindGuntur_700Bold", fontSize: 8, color: "rgba(255,255,160,0.8)", marginTop: 3 },
});

// ── Dynamic Sky Panel ─────────────────────────────────────────────────────────
function getSkyTheme(now: number, srH: number, ssH: number) {
  if (now < srH - 0.5) return { colors: ["#050818","#0E1840","#1A255A"] as const, label: "ప్రాతఃకాలం", night: true  };
  if (now < srH + 1)   return { colors: ["#6A1800","#CC3800","#FF8030"] as const, label: "సూర్యోదయం",  night: false };
  if (now < ssH - 2)   return { colors: ["#072050","#0E4488","#1868B0"] as const, label: "పగలు",        night: false };
  if (now < ssH)       return { colors: ["#701000","#B82800","#FF5020"] as const, label: "సాయంత్రం",   night: false };
  return                      { colors: ["#060610","#10103A","#1A1A50"] as const, label: "రాత్రి",       night: true  };
}

function DynamicSkyPanel({ sunrise, sunset, srH, ssH }: { sunrise: string; sunset: string; srH: number; ssH: number }) {
  const now = moment().hour() + moment().minute() / 60;
  const sky = getSkyTheme(now, srH, ssH);

  return (
    <LinearGradient colors={sky.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={sk.panel}>
      <View style={sk.row}>
        <View style={sk.item}>
          <MaterialCommunityIcons name="weather-sunset-up" size={20} color="#FFC060" />
          <Text style={sk.label}>సూర్యోదయం</Text>
          <Text style={sk.time}>{sunrise}</Text>
        </View>
        <View style={sk.center}>
          <AnimatedSunIcon size={44} nightMode={sky.night} />
          <Text style={sk.skyLabel}>{sky.label}</Text>
        </View>
        <View style={sk.item}>
          <MaterialCommunityIcons name="weather-sunset-down" size={20} color="#FF8040" />
          <Text style={sk.label}>సూర్యాస్తమయం</Text>
          <Text style={sk.time}>{sunset}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const sk = StyleSheet.create({
  panel:    { borderRadius: 12, borderWidth: 1, borderColor: "rgba(212,175,55,0.3)", paddingVertical: 8 },
  row:      { flexDirection: "row", alignItems: "center", paddingHorizontal: 10 },
  item:     { flex: 1, alignItems: "center", gap: 3 },
  label:    { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,220,160,0.85)", textAlign: "center" },
  time:     { fontFamily: "Poppins_700Bold", fontSize: 14, color: "#FFE060" },
  center:   { alignItems: "center", paddingHorizontal: 6, gap: 2 },
  skyLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,230,160,0.7)" },
});

// ── Shared helpers ────────────────────────────────────────────────────────────
function GoldLine() {
  return (
    <View style={gl.line}>
      <View style={gl.bar} />
      <Text style={gl.dot}>❖</Text>
      <View style={gl.bar} />
    </View>
  );
}
const gl = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", marginVertical: 4 },
  bar:  { flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.35)" },
  dot:  { fontSize: 10, color: "rgba(212,175,55,0.65)", marginHorizontal: 8 },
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
function VDivider() { return <View style={lc.div} />; }
const lc = StyleSheet.create({
  cell: { flex: 1, alignItems: "center", paddingVertical: 7 },
  lbl:  { fontFamily: "HindGuntur_700Bold", fontSize: 9, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.4, textAlign: "center" },
  val:  { fontFamily: "Ramabhadra_400Regular", fontSize: 16, color: "#FFE97A", marginTop: 2, textAlign: "center" },
  sub:  { fontFamily: "HindGuntur_400Regular", fontSize: 8, color: "rgba(255,200,100,0.55)", marginTop: 1, textAlign: "center" },
  div:  { width: 1, backgroundColor: "rgba(212,175,55,0.18)", alignSelf: "stretch" },
});

const PANEL: any = { backgroundColor: "rgba(10,2,2,0.84)", borderWidth: 1, borderColor: "rgba(212,175,55,0.28)", borderRadius: 12 };

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState<any>(null);
  const [nextFest, setNextFest] = useState<any>(null);
  const [isMuted, setIsMuted]   = useState(true);
  const insets = useSafeAreaInsets();

  const loadData = useCallback(() => {
    if (!localObserver) return;
    const data = getDualPanchangam(new Date(), localObserver, homeObserver);
    setDualData(data);
    const fests = getUpcomingFestivals(1);
    setNextFest(fests[0] || null);
  }, [localObserver, homeObserver]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad    = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const loadPulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(loadPulse, { toValue: 1.08, duration: 1600, useNativeDriver: true }),
      Animated.timing(loadPulse, { toValue: 1,    duration: 1600, useNativeDriver: true }),
    ])).start();
  }, []);

  if (loading || !dualData) {
    const todayVar = new Date().getDay();
    return (
      <View style={[s.screen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted />
        <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />
        <View style={s.loadWrap}>
          <Animated.View style={{ transform: [{ scale: loadPulse }] }}>
            <VaraDeityIcon varaIndex={todayVar} />
          </Animated.View>
          <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 20 }} />
          <Text style={s.loadText}>పంచాంగం లెక్కిస్తోంది</Text>
        </View>
      </View>
    );
  }

  const { local } = dualData;
  const p   = local.panchang;
  const ina = local.inauspicious;

  const sr     = moment(p.sunrise, "hh:mm A");
  const ss     = moment(p.sunset,  "hh:mm A");
  const totalMin = ss.diff(sr, "minutes");
  const brahma = sr.clone().subtract(96, "minutes").format("h:mm A");
  const abhiS  = sr.clone().add(Math.floor(totalMin * 7 / 15), "minutes").format("h:mm A");
  const abhiE  = sr.clone().add(Math.ceil(totalMin  * 8 / 15), "minutes").format("h:mm A");
  const srH    = sr.hour() + sr.minute() / 60;
  const ssH    = ss.hour() + ss.minute() / 60;

  const festDays  = nextFest ? moment(nextFest.date).diff(moment().startOf("day"), "days") : null;
  const festLabel = festDays === 0 ? "ఈ రోజు!" : festDays === 1 ? "రేపు" : `${festDays} రోజులు`;

  const varaIdx:  number = p.vara?.index  ?? new Date().getDay();
  const tithiIdx: number = p.tithi?.index ?? 0;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />

      {/* ── Header — expo-image Kalamkari art banner ── */}
      <View style={[s.headerWrap, { paddingTop: topPad }]}>
        <View style={s.headerArt}>
          <ExpoImage
            source={HEADER_ART}
            placeholder={{ blurhash: HEADER_BLURHASH }}
            contentFit="cover"
            transition={300}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["rgba(5,0,0,0.72)","rgba(40,0,0,0.38)","rgba(5,0,0,0.76)"]}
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
        </View>
      </View>

      {/* ── Main content ── */}
      <View style={[s.content, { paddingBottom: bottomPad + 4 }]}>

        {/* Vara panel */}
        <View style={s.varaPanel}>
          <View style={s.varaLeft}>
            <VaraDeityIcon varaIndex={varaIdx} />
            <Text style={s.deityName}>{VARA_DATA[varaIdx]?.name}</Text>
          </View>

          <View style={s.varaRight}>
            <View style={s.varaTopRow}>
              <Text style={s.varaName}>{p.vara.name}</Text>
              <View style={s.pakshaPill}>
                <Text style={s.pakshaTxt}>{p.tithi.paksha}</Text>
              </View>
            </View>
            <Text style={s.varaDate}>
              {moment(p.date).format("DD MMMM YYYY")}{p.masam ? ` · ${p.masam}` : ""}
            </Text>
            <View style={s.moonRow}>
              <MoonPhase tithiIdx={tithiIdx} />
              <View style={s.moonInfo}>
                <Text style={s.tithiName}>{p.tithi.name}</Text>
                <Text style={s.pakshaSub}>{p.tithi.paksha}</Text>
                {p.tithi.endsAt !== "—" && <Text style={s.tithiEnd}>{p.tithi.endsAt} వరకు</Text>}
              </View>
            </View>
          </View>
        </View>

        <GoldLine />

        {/* Pancha Limbs 3×2 */}
        <View style={s.limbPanel}>
          <View style={s.limbRow}>
            <LimbCell label="నక్షత్రం" value={p.nakshatra.name}
              sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
            <VDivider />
            <LimbCell label="యోగం" value={p.yoga.name}
              sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
            <VDivider />
            <LimbCell label="కరణం" value={p.karana.name} />
          </View>
          <View style={s.limbHDiv} />
          <View style={s.limbRow}>
            <LimbCell label="తిథి" value={p.tithi.name}
              sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
            <VDivider />
            <LimbCell label="వారం" value={p.vara.name} />
            <VDivider />
            <LimbCell label="మాసం" value={p.masam || "—"} />
          </View>
        </View>

        <GoldLine />

        {/* Dynamic sky */}
        <DynamicSkyPanel sunrise={p.sunrise} sunset={p.sunset} srH={srH} ssH={ssH} />

        <GoldLine />

        {/* Auspicious / inauspicious times */}
        <View style={s.timesPanel}>
          {/* expo-image diya with blur-hash placeholder */}
          <ExpoImage
            source={DIYA_ICON}
            placeholder={{ blurhash: DIYA_BLURHASH }}
            contentFit="contain"
            transition={200}
            style={s.diyaIcon}
          />
          <View style={s.timesContent}>
            <Text style={s.timesHead}>శుభ సమయములు</Text>
            <View style={s.timesCells}>
              <View style={s.timeCell}>
                <Text style={s.tcLbl}>బ్రహ్మ ముహూర్తం</Text>
                <Text style={s.tcVal}>{brahma}</Text>
              </View>
              <View style={s.timeCell}>
                <Text style={s.tcLbl}>అభిజిత్</Text>
                <Text style={s.tcVal}>{abhiS}–{abhiE}</Text>
              </View>
            </View>
            <Text style={[s.timesHead, s.timesHeadD]}>అశుభ సమయములు</Text>
            <View style={s.timesCells}>
              {[
                { lbl: "రాహు కాలం",   val: `${ina.rahuKaalam.start}–${ina.rahuKaalam.end}` },
                { lbl: "యమగండం",     val: `${ina.yamagandam.start}–${ina.yamagandam.end}` },
                { lbl: "గులిక కాలం", val: `${ina.gulikaKaal.start}–${ina.gulikaKaal.end}` },
              ].map(({ lbl, val }) => (
                <View key={lbl} style={[s.timeCell, s.timeCellD]}>
                  <Text style={[s.tcLbl, s.tcLblD]}>{lbl}</Text>
                  <Text style={[s.tcVal, s.tcValD]}>{val}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Festival strip */}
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

const s = StyleSheet.create({
  screen:   { flex: 1, backgroundColor: "#050000" },
  dim:      { backgroundColor: "rgba(0,0,0,0.50)" },
  loadWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadText: { fontFamily: "Ramabhadra_400Regular", fontSize: 20, color: Colors.gold, marginTop: 16,
              textShadowColor: "rgba(255,215,0,0.7)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },

  headerWrap:    { width: "100%" },
  headerArt:     { width: "100%", height: 90, overflow: "hidden" },
  headerOverlay: { flex: 1, paddingHorizontal: 16, justifyContent: "center" },
  headerRow:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle:   { fontFamily: "Ramabhadra_400Regular", fontSize: 26, color: "#FFD700",
                   textShadowColor: "rgba(0,0,0,0.95)", textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 6 },
  headerSub:     { fontFamily: "Poppins_400Regular", fontSize: 9, color: "rgba(255,235,150,0.85)", marginTop: 1 },
  headerRight:   { flexDirection: "row", alignItems: "center", gap: 8 },
  muteBtn:       { width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(0,0,0,0.45)",
                   borderWidth: 1, borderColor: "rgba(212,175,55,0.5)", justifyContent: "center", alignItems: "center" },
  dateBadge:     { width: 44, height: 44, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.5)",
                   borderWidth: 1.5, borderColor: Colors.gold, justifyContent: "center", alignItems: "center" },
  dateDay:       { fontFamily: "Poppins_800ExtraBold", fontSize: 16, color: Colors.gold, lineHeight: 18 },
  dateMon:       { fontFamily: "Poppins_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)" },

  content:   { flex: 1, paddingHorizontal: 10, paddingTop: 5, justifyContent: "space-between" },

  varaPanel:  { ...PANEL, flexDirection: "row", paddingHorizontal: 12, paddingVertical: 10, gap: 12, alignItems: "flex-start" },
  varaLeft:   { alignItems: "center", gap: 4 },
  deityName:  { fontFamily: "HindGuntur_600SemiBold", fontSize: 8.5, color: "rgba(255,215,0,0.7)", textAlign: "center", maxWidth: 72 },
  varaRight:  { flex: 1 },
  varaTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  varaName:   { fontFamily: "Ramabhadra_400Regular", fontSize: 28, color: "#FFD700", flex: 1,
                textShadowColor: "rgba(255,215,0,0.35)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 },
  pakshaPill: { backgroundColor: "rgba(212,175,55,0.18)", borderWidth: 1, borderColor: Colors.gold,
                borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  pakshaTxt:  { fontFamily: "HindGuntur_600SemiBold", fontSize: 10, color: Colors.gold },
  varaDate:   { fontFamily: "HindGuntur_600SemiBold", fontSize: 11.5, color: "rgba(255,220,150,0.8)", marginTop: 2 },
  moonRow:    { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  moonInfo:   { flex: 1 },
  tithiName:  { fontFamily: "Ramabhadra_400Regular", fontSize: 15, color: "#FFE97A" },
  pakshaSub:  { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: "rgba(255,200,120,0.7)", marginTop: 1 },
  tithiEnd:   { fontFamily: "HindGuntur_400Regular", fontSize: 8.5, color: "rgba(255,180,100,0.6)", marginTop: 2 },

  limbPanel:  { ...PANEL, overflow: "hidden" },
  limbRow:    { flexDirection: "row" },
  limbHDiv:   { height: 1, backgroundColor: "rgba(212,175,55,0.18)", marginHorizontal: 10 },

  timesPanel:   { ...PANEL, flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8, gap: 10 },
  diyaIcon:     { width: 50, height: 50, borderRadius: 8 },
  timesContent: { flex: 1 },
  timesHead:    { fontFamily: "HindGuntur_700Bold", fontSize: 8.5, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 },
  timesHeadD:   { color: "rgba(255,90,70,0.7)", marginTop: 5 },
  timesCells:   { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  timeCell:     { backgroundColor: "rgba(212,175,55,0.10)", borderWidth: 1, borderColor: "rgba(212,175,55,0.28)",
                  borderRadius: 7, paddingHorizontal: 6, paddingVertical: 4, alignItems: "center", minWidth: 74 },
  timeCellD:    { backgroundColor: "rgba(160,20,20,0.15)", borderColor: "rgba(220,70,50,0.35)" },
  tcLbl:        { fontFamily: "HindGuntur_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)", textTransform: "uppercase" },
  tcLblD:       { color: "rgba(255,130,110,0.8)" },
  tcVal:        { fontFamily: "Poppins_600SemiBold", fontSize: 10.5, color: "#FFE060", marginTop: 1 },
  tcValD:       { color: "#FF8070" },

  festPanel:    { ...PANEL, flexDirection: "row", alignItems: "center", gap: 8,
                  paddingHorizontal: 12, paddingVertical: 8,
                  backgroundColor: "rgba(25,8,0,0.90)", borderColor: "rgba(212,175,55,0.45)" },
  festName:     { flex: 1, fontFamily: "HindGuntur_600SemiBold", fontSize: 14, color: "#FFE97A" },
  festBadge:    { backgroundColor: Colors.maroon, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  festBadgeTxt: { fontFamily: "Poppins_600SemiBold", fontSize: 9.5, color: Colors.gold },
});
