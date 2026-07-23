import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Animated,
  Dimensions,
  Modal,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image as ExpoImage } from "expo-image";
import BackgroundVideo from "@/components/BackgroundVideo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { router } from "expo-router";
import { useUser } from "@/context/UserContext";
import { getDualPanchangam, getUpcomingFestivals, getFestivalsForMonth,
  TITHI_NAMES_EN, NAKSHATRA_NAMES_EN, YOGA_NAMES_EN, KARANA_NAMES_EN,
  VARA_NAMES_EN, PAKSHA_EN } from "@/lib/PanchangEngine";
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
// icon: single MaterialCommunityIcons name — one clear symbol per deity
const VARA_DATA: Record<number, {
  name: string;
  icon: string;
  colors: readonly [string, string, string];
  fg: string;
  shine: string;   // glass highlight tint
}> = {
  0: { name: "సూర్యుడు",    icon: "white-balance-sunny",   colors: ["#7A2000","#B83800","#E05818"] as const, fg: "#FFEAA0", shine: "rgba(255,220,100,0.18)" },
  1: { name: "శివుడు",      icon: "moon-waxing-crescent",  colors: ["#0A1658","#122280","#1A30A8"] as const, fg: "#C8DAFF", shine: "rgba(180,200,255,0.15)" },
  2: { name: "హనుమంతుడు",  icon: "fire",                  colors: ["#5C0600","#8C0C00","#BC1C08"] as const, fg: "#FFD0A8", shine: "rgba(255,140,80,0.18)"  },
  3: { name: "విష్ణువు",    icon: "circle-slice-8",        colors: ["#082E16","#0E4A22","#166030"] as const, fg: "#A0F0B8", shine: "rgba(100,230,140,0.16)" },
  4: { name: "బృహస్పతి",   icon: "lightning-bolt",        colors: ["#5C2A00","#8C4200","#C06000"] as const, fg: "#FFE8A0", shine: "rgba(255,210,80,0.18)"  },
  5: { name: "లక్ష్మీదేవి",  icon: "flower-tulip",          colors: ["#500030","#7E0848","#AE1268"] as const, fg: "#FFD0E8", shine: "rgba(255,160,210,0.18)" },
  6: { name: "శనిదేవుడు",   icon: "weather-night",         colors: ["#060610","#0E0E20","#161630"] as const, fg: "#90A8D0", shine: "rgba(130,160,220,0.13)" },
};

// ── Enriched deity icon ───────────────────────────────────────────────────────
// Design: deep gradient circle + glass shine arc + icon with subtle drop shadow
function VaraDeityIcon({ idx, size = 52 }: { idx: number; size?: number }) {
  const d      = VARA_DATA[idx] ?? VARA_DATA[0];
  const iSize  = Math.round(size * 0.50);   // icon takes 50% of circle
  const shineW = size * 0.54;
  const shineH = size * 0.28;

  return (
    <LinearGradient
      colors={d.colors}
      start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }}
      style={[di.circle, { width: size, height: size, borderRadius: size / 2 }]}
    >
      {/* Glass highlight — top-left arc, like iOS icon polish */}
      <View style={[di.shine, {
        width: shineW, height: shineH,
        borderRadius: shineW / 2,
        backgroundColor: d.shine,
        top: size * 0.10, left: size * 0.10,
      }]} />

      {/* Icon: shadow copy offset for lift effect */}
      <MaterialCommunityIcons
        name={d.icon as any}
        size={iSize}
        color="rgba(0,0,0,0.30)"
        style={{ position: "absolute", top: size / 2 - iSize / 2 + 1.5, left: size / 2 - iSize / 2 + 1.5 }}
      />
      {/* Icon: main, coloured */}
      <MaterialCommunityIcons name={d.icon as any} size={iSize} color={d.fg} />
    </LinearGradient>
  );
}

const di = StyleSheet.create({
  circle: {
    alignItems: "center", justifyContent: "center", overflow: "hidden",
    borderWidth: 1.5, borderColor: "rgba(212,175,55,0.50)",
  },
  shine: { position: "absolute", transform: [{ rotate: "-18deg" }] },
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
    const spinLoop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, useNativeDriver: true }));
    const glowLoop = Animated.loop(Animated.sequence([
      Animated.timing(gl, { toValue: 1,   duration: 2400, useNativeDriver: true }),
      Animated.timing(gl, { toValue: 0.5, duration: 2400, useNativeDriver: true }),
    ]));
    spinLoop.start();
    glowLoop.start();

    return () => {
      spinLoop.stop();
      glowLoop.stop();
    };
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
      style={[gp.base, { paddingVertical: 6 }]}>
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

// ── Gradient panel (all data cards) ──────────────────────────────────────────
// Mimics the deity icon's deep 3-stop gradient — subtle center lift
const GRAD_PANEL_COLORS = [
  "rgba(24,5,2,0.93)", "rgba(14,3,1,0.89)", "rgba(22,5,2,0.93)",
] as const;

function GradPanel({ style, children }: { style?: any; children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={GRAD_PANEL_COLORS}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[gp.base, style]}
    >
      {children}
    </LinearGradient>
  );
}
const gp = StyleSheet.create({
  base: { borderWidth: 1, borderColor: "rgba(212,175,55,0.28)", borderRadius: 10 },
});

// ── Breathing icon wrapper (0.98 → 1.02 scale loop) ─────────────────────────
function BreathingIcon({ name, size, color }: { name: string; size: number; color: string }) {
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const breatheLoop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1.02, duration: 1400, useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0.98, duration: 1400, useNativeDriver: true }),
    ]));
    breatheLoop.start();

    return () => {
      breatheLoop.stop();
    };
  }, []);
  return (
    <Animated.View style={{ transform: [{ scale: breath }] }}>
      <MaterialCommunityIcons name={name as any} size={size} color={color} />
    </Animated.View>
  );
}

// ── 3D Sun badge (gradient circle + chakra icon, breathing scale) ─────────────
function SunBadge({ size = 18 }: { size?: number }) {
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const breatheLoop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1.02, duration: 1400, useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0.98, duration: 1400, useNativeDriver: true }),
    ]));
    breatheLoop.start();

    return () => {
      breatheLoop.stop();
    };
  }, []);
  return (
    <Animated.View style={{ transform: [{ scale: breath }] }}>
      <LinearGradient colors={["#FFE040","#FF8800","#FF5500"]}
        start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2,
          alignItems: "center", justifyContent: "center",
          borderWidth: 1, borderColor: "rgba(255,230,80,0.60)" }}>
        <MaterialCommunityIcons name="white-balance-sunny" size={Math.round(size * 0.65)} color="#FFF3A0" />
      </LinearGradient>
    </Animated.View>
  );
}

// ── 3D Moon badge (silver-blue gradient circle + crescent, breathing) ─────────
function MoonBadge({ size = 18 }: { size?: number }) {
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const breatheLoop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1.02, duration: 1600, useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0.98, duration: 1600, useNativeDriver: true }),
    ]));
    breatheLoop.start();

    return () => {
      breatheLoop.stop();
    };
  }, []);
  return (
    <Animated.View style={{ transform: [{ scale: breath }] }}>
      <LinearGradient colors={["#1A2A6C","#2E4090","#B8C8F0"]}
        start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2,
          alignItems: "center", justifyContent: "center",
          borderWidth: 1, borderColor: "rgba(180,200,255,0.50)" }}>
        <MaterialCommunityIcons name="moon-waning-crescent" size={Math.round(size * 0.65)} color="#D8E8FF" />
      </LinearGradient>
    </Animated.View>
  );
}

// ── Glassmorphic Limb Card ────────────────────────────────────────────────────
// Each of the 4 secondary limbs (Tithi/Nakshatra/Yoga/Karana) lives here.
// "Simple Shine" style: 1px gold top-edge highlight + inset glow.
function LimbCard({ lbl, val, sub, moon, glow }: {
  lbl: string; val: string; sub?: string; moon?: number; glow?: boolean;
}) {
  return (
    <View style={lb.card}>
      <View style={lb.shine} />
      {moon !== undefined && <TinyMoon tithiIdx={moon} />}
      <Text style={lb.lbl} allowFontScaling={false}>{lbl}</Text>
      <Text style={[lb.val, glow ? lb.valGlow : undefined]}
        numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>{val}</Text>
      {sub ? <Text style={lb.sub} allowFontScaling={false}>{sub}</Text> : null}
    </View>
  );
}
const lb = StyleSheet.create({
  card:  { backgroundColor: "rgba(18,3,1,0.93)", borderWidth: 1,
           borderColor: "rgba(212,175,55,0.30)", borderRadius: 9,
           alignItems: "center", justifyContent: "center",
           paddingVertical: 8, paddingHorizontal: 3, overflow: "hidden" },
  shine: { position: "absolute", top: 0, left: 0, right: 0, height: 1.5,
           backgroundColor: "rgba(255,245,180,0.38)" },
  lbl:   { fontFamily: F.te600, fontSize: 10, color: "rgba(255,215,0,0.45)",
           letterSpacing: 0.2, includeFontPadding: false, lineHeight: 13, textAlign: "center" },
  val:   { fontFamily: F.display, fontSize: 30, color: "#FFE870", marginTop: 1,
           includeFontPadding: false, textAlign: "center", lineHeight: 34 },
  valGlow: { textShadowColor: "rgba(212,175,55,0.80)", textShadowOffset: { width: 0, height: 0 },
             textShadowRadius: 10 },
  sub:   { fontFamily: F.te400, fontSize: 10, color: "rgba(255,195,90,0.60)", marginTop: 1,
           includeFontPadding: false, lineHeight: 13, textAlign: "center" },
});

// ── Sankalpam Modal ───────────────────────────────────────────────────────────
function SankalpamModal({ visible, onClose, p, label }: {
  visible: boolean; onClose: () => void;
  p: any; label: string;
}) {
  if (!visible) return null;
  const lines = [
    "ఓం శ్రీ మహా గణాధిపతయే నమః | శ్రీ లక్ష్మీ నారాయణాభ్యాం నమః |",
    "",
    "జంబూ ద్వీపే, భరత వర్షే, భరత ఖండే,",
    "మేరోః దక్షిణ దిగ్భాగే, కృష్ణా కావేరీ మధ్య ప్రదేశే,",
    `${label} నగరే, అస్మిన్ వర్తమాన వ్యావహారిక`,
    "",
    `${p.samvatsara ?? ""} నామ సంవత్సరే,`,
    `${p.ayanam ?? ""} కాలే, ${p.rithu ?? ""} ఋతౌ,`,
    `${p.masam ?? ""} మాసే, ${p.tithi?.paksha ?? ""} పక్షే,`,
    `${p.tithi?.name ?? ""} తిథౌ,`,
    `${p.vara?.name ?? ""} వాసరే,`,
    `${p.nakshatra?.name ?? ""} నక్షత్రే,`,
    `${p.yoga?.name ?? ""} యోగే,`,
    `${p.karana?.name ?? ""} కరణే,`,
    "",
    "శుభ కార్యం కరిష్యే |",
  ];
  return (
    <Modal visible transparent animationType="fade">
      <View style={sm.backdrop}>
        <View style={sm.sheet}>
          <View style={sm.shine} />
          <Text style={sm.title} allowFontScaling={false}>సంకల్పం</Text>
          <View style={sm.sep} />
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
            {lines.map((line, i) => (
              <Text key={i} style={[sm.body, line === "" && { height: 6 }]} allowFontScaling={false}>{line}</Text>
            ))}
          </ScrollView>
          <View style={sm.sep} />
          <TouchableOpacity style={sm.closeBtn} onPress={onClose} activeOpacity={0.75}>
            <Text style={sm.closeTxt} allowFontScaling={false}>మూసివేయి</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
const sm = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.82)",
              justifyContent: "center", alignItems: "center", zIndex: 100 },
  sheet:    { backgroundColor: "#140303", borderWidth: 1.5,
              borderColor: "rgba(212,175,55,0.55)", borderRadius: 14,
              padding: 18, width: 310, overflow: "hidden" },
  shine:    { position: "absolute", top: 0, left: 0, right: 0, height: 2,
              backgroundColor: "rgba(255,245,160,0.40)" },
  title:    { fontFamily: F.display, fontSize: 22, color: Colors.gold, textAlign: "center",
              includeFontPadding: false, marginBottom: 2 },
  sep:      { height: 1, backgroundColor: "rgba(212,175,55,0.20)", marginVertical: 10 },
  body:     { fontFamily: F.te400, fontSize: 13, color: "rgba(255,230,170,0.90)",
              includeFontPadding: false, lineHeight: 21, textAlign: "center" },
  closeBtn: { backgroundColor: "rgba(212,175,55,0.14)", borderWidth: 1,
              borderColor: "rgba(212,175,55,0.45)", borderRadius: 8,
              paddingVertical: 9, alignItems: "center", marginTop: 4 },
  closeTxt: { fontFamily: F.te600, fontSize: 13, color: Colors.gold, includeFontPadding: false },
});

// ── Culture strip (Samvatsara · Masam · Ayanam · Rithu) ───────────────────────
function CultureStrip({ samvatsara, masam, ayanam, rithu }: {
  samvatsara: string; masam: string; ayanam: string; rithu: string;
}) {
  const items = [
    { lbl: "సంవత్సరం", val: samvatsara },
    { lbl: "మాసం",     val: masam      },
    { lbl: "అయనం",     val: ayanam     },
    { lbl: "ఋతువు",    val: rithu      },
  ];
  return (
    <GradPanel style={cu.strip}>
      {items.map((item, i) => (
        <React.Fragment key={item.lbl}>
          {i > 0 && <View style={cu.vdiv} />}
          <View style={cu.cell}>
            <Text style={cu.lbl}>{item.lbl}</Text>
            <Text style={cu.val} numberOfLines={1} adjustsFontSizeToFit>{item.val}</Text>
          </View>
        </React.Fragment>
      ))}
    </GradPanel>
  );
}
const cu = StyleSheet.create({
  strip: { flexDirection: "row" },
  cell:  { flex: 1, alignItems: "center", paddingVertical: 6, paddingHorizontal: 2 },
  vdiv:  { width: 1, backgroundColor: "rgba(212,175,55,0.16)", alignSelf: "stretch" },
  lbl:   { fontFamily: F.te600, fontSize: 8.5, color: "rgba(255,215,0,0.55)", letterSpacing: 0.2,
           includeFontPadding: false, lineHeight: 11, textAlign: "center" },
  val:   { fontFamily: F.display, fontSize: 14, color: "#FFE870", marginTop: 1,
           includeFontPadding: false, lineHeight: 17, textAlign: "center" },
});

// ── Traditional decorative border frame ──────────────────────────────────────
// Double-line gold border below the header with corner diamonds + mid-edge ❖
// Pure overlay — position:absolute — takes zero layout space.
function BorderFrame({ contentTop, bottomPad }: { contentTop: number; bottomPad: number }) {
  const { width: W, height: H } = Dimensions.get("window");
  const aH  = H - contentTop;       // available height inside frame
  const midX = W / 2 - 6;           // horizontal center (for mid-edge ornament)
  const midY = aH / 2 - 7;          // vertical center

  const G1 = "rgba(212,175,55,0.62)";  // outer line + corners
  const G2 = "rgba(212,175,55,0.26)";  // inner line
  const O  = 5;   // outer border: px from screen edge
  const I  = 10;  // inner border: px from outer border
  const bO = bottomPad + O;
  const bI = bottomPad + I + 4;

  // Rotated 45° = diamond
  const dia = (top?: number, left?: number, bottom?: number, right?: number) => ({
    position: "absolute" as const,
    width: 9, height: 9,
    borderWidth: 1.5, borderColor: G1,
    transform: [{ rotate: "45deg" }] as any,
    ...(top    != null && { top    }),
    ...(left   != null && { left   }),
    ...(bottom != null && { bottom }),
    ...(right  != null && { right  }),
  });
  const ornStyle = (top?: number, left?: number, bottom?: number, right?: number) => ({
    position: "absolute" as const,
    fontSize: 11, color: G1,
    includeFontPadding: false, lineHeight: 12,
    ...(top    != null && { top    }),
    ...(left   != null && { left   }),
    ...(bottom != null && { bottom }),
    ...(right  != null && { right  }),
  });

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: contentTop }]}>
      {/* ── Outer border line ── */}
      <View style={{ position: "absolute", top: O, left: O, right: O, bottom: bO,
                     borderWidth: 1.5, borderColor: G1 }} />
      {/* ── Inner border line ── */}
      <View style={{ position: "absolute", top: I, left: I, right: I, bottom: bI,
                     borderWidth: 0.7, borderColor: G2 }} />

      {/* ── Corner diamonds (4 corners, placed at outer border intersections) ── */}
      <View style={dia(O - 4, O - 4)} />
      <View style={dia(O - 4, undefined, undefined, O - 4)} />
      <View style={dia(undefined, O - 4, bO - 4)} />
      <View style={dia(undefined, undefined, bO - 4, O - 4)} />

      {/* ── Mid-edge ornaments ── */}
      <Text style={ornStyle(O - 7, midX)}>❖</Text>
      <Text style={ornStyle(undefined, midX, bO - 7)}>❖</Text>
      <Text style={ornStyle(midY, O - 7)}>❖</Text>
      <Text style={ornStyle(midY, undefined, undefined, O - 7)}>❖</Text>
    </View>
  );
}

// ── Date Picker Modal ─────────────────────────────────────────────────────────
const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const DOW_HEADERS = ["Su","Mo","Tu","We","Th","Fr","Sa"];

// Build week-rows from firstDow offset and total days in month
function buildCalendarWeeks(firstDow: number, daysInMon: number): Array<Array<number | null>> {
  const rows: Array<Array<number | null>> = [];
  let row: Array<number | null> = Array(firstDow).fill(null);
  for (let d = 1; d <= daysInMon; d++) {
    row.push(d);
    if (row.length === 7) { rows.push(row); row = []; }
  }
  if (row.length > 0) {
    while (row.length < 7) row.push(null);
    rows.push(row);
  }
  return rows;
}

function DatePickerModal({
  visible, selected, onClose, onSelect,
}: {
  visible: boolean; selected: Date; onClose: () => void; onSelect: (d: Date) => void;
}) {
  const [vy, setVy] = useState(selected.getFullYear());
  const [vm, setVm] = useState(selected.getMonth()); // 0-indexed

  // Reset calendar view to the selected date whenever modal opens
  useEffect(() => {
    if (visible) {
      setVy(selected.getFullYear());
      setVm(selected.getMonth());
    }
  }, [visible, selected]);

  const today    = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const selKey   = `${selected.getFullYear()}-${selected.getMonth()}-${selected.getDate()}`;

  // Build festival lookup for this month
  const monthFests = getFestivalsForMonth(vy, vm + 1);
  const festByDay: Record<number, boolean> = {};
  monthFests.forEach(f => {
    const d = parseInt(f.date.split("-")[2], 10);
    festByDay[d] = true;
  });

  const firstDow  = new Date(vy, vm, 1).getDay();
  const daysInMon = new Date(vy, vm + 1, 0).getDate();
  const weeks     = buildCalendarWeeks(firstDow, daysInMon);

  const prevMonth = () => {
    if (vm === 0) { setVm(11); setVy(y => y - 1); }
    else setVm(m => m - 1);
  };
  const nextMonth = () => {
    if (vm === 11) { setVm(0); setVy(y => y + 1); }
    else setVm(m => m + 1);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={dp.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
        <View style={dp.sheet}>
          {/* Title + close */}
          <View style={dp.sheetHeader}>
            <Text style={dp.sheetTitle}>తేదీ ఎంచుకోండి</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={Colors.gold} />
            </TouchableOpacity>
          </View>

          {/* Year row */}
          <View style={dp.yearRow}>
            <TouchableOpacity style={dp.yBtn} onPress={() => setVy(y => y - 1)}>
              <Ionicons name="chevron-back" size={14} color="rgba(212,175,55,0.65)" />
            </TouchableOpacity>
            <Text style={dp.yearTxt}>{vy}</Text>
            <TouchableOpacity style={dp.yBtn} onPress={() => setVy(y => y + 1)}>
              <Ionicons name="chevron-forward" size={14} color="rgba(212,175,55,0.65)" />
            </TouchableOpacity>
          </View>

          {/* Month navigation */}
          <View style={dp.navRow}>
            <TouchableOpacity style={dp.navBtn} onPress={prevMonth}>
              <Ionicons name="chevron-back" size={20} color={Colors.gold} />
            </TouchableOpacity>
            <Text style={dp.navMonth}>{MONTH_NAMES[vm].toUpperCase()}</Text>
            <TouchableOpacity style={dp.navBtn} onPress={nextMonth}>
              <Ionicons name="chevron-forward" size={20} color={Colors.gold} />
            </TouchableOpacity>
          </View>

          {/* Day-of-week headers */}
          <View style={dp.weekRow}>
            {DOW_HEADERS.map(d => (
              <Text key={d} style={dp.dowTxt}>{d}</Text>
            ))}
          </View>

          {/* Calendar grid — one View per week row, flex-based (no %widths) */}
          {weeks.map((week, wi) => (
            <View key={wi} style={dp.weekRow}>
              {week.map((day, ci) => {
                if (day === null) return <View key={ci} style={dp.cell} />;
                const cellKey = `${vy}-${vm}-${day}`;
                const isToday = cellKey === todayKey;
                const isSel   = cellKey === selKey;
                return (
                  <TouchableOpacity
                    key={ci}
                    style={[dp.cell, isSel && dp.cellSel, isToday && !isSel && dp.cellToday]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onSelect(new Date(vy, vm, day));
                      onClose();
                    }}
                  >
                    <Text style={[dp.dayNum, isSel && dp.dayNumSel, isToday && !isSel && dp.dayNumToday]}>
                      {day}
                    </Text>
                    {festByDay[day] && <View style={dp.festDot} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}

          {/* Jump to today */}
          <TouchableOpacity style={dp.todayBtn} onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSelect(new Date());
            onClose();
          }}>
            <Text style={dp.todayTxt}>ఈ రోజు</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function GoldDivider() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 3 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.28)" }} />
      <Text style={{ fontSize: 9, color: "rgba(212,175,55,0.55)", marginHorizontal: 7 }}>❖</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.28)" }} />
    </View>
  );
}

function LimbCell({ lbl, val, sub, moon }: { lbl: string; val: string; sub?: string; moon?: number }) {
  return (
    <View style={lc.cell}>
      <View style={lc.lblRow}>
        {moon !== undefined && <TinyMoon tithiIdx={moon} />}
        <Text style={lc.lbl} allowFontScaling={false}>{lbl}</Text>
      </View>
      <Text style={lc.val} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>{val}</Text>
      {sub ? <Text style={lc.sub} allowFontScaling={false}>{sub}</Text> : null}
    </View>
  );
}
function VLine() { return <View style={{ width: 1, backgroundColor: "rgba(212,175,55,0.13)", alignSelf: "stretch" }} />; }
function HLine() { return <View style={{ height: 1, backgroundColor: "rgba(212,175,55,0.13)", marginHorizontal: 6 }} />; }
const lc = StyleSheet.create({
  cell:   { flex: 1, alignItems: "center", paddingVertical: 10, paddingHorizontal: 4 },
  lblRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  lbl:    { fontFamily: F.te600, fontSize: 9, color: "rgba(255,215,0,0.50)", letterSpacing: 0.2,
            includeFontPadding: false, lineHeight: 12, textAlign: "center" },
  val:    { fontFamily: F.display, fontSize: 19, color: "#FFE870", marginTop: 3,
            includeFontPadding: false, textAlign: "center", lineHeight: 23 },
  sub:    { fontFamily: F.te400, fontSize: 10, color: "rgba(255,195,90,0.55)", marginTop: 2,
            includeFontPadding: false, lineHeight: 13, textAlign: "center" },
});

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData]       = useState<any>(null);
  const [nextFest, setNextFest]       = useState<any>(null);
  const [isMuted, setIsMuted]         = useState(true);
  const [lang, setLang]               = useState<"te" | "en">("te");
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSankalpam, setShowSankalpam]   = useState(false);
  const insets  = useSafeAreaInsets();

  const loadData = useCallback((forDate: Date = selectedDate) => {
    if (!localObserver) return;
    try {
      const data = getDualPanchangam(forDate, localObserver, homeObserver);
      setDualData(data);
      setNextFest((getUpcomingFestivals(1) || [])[0] || null);
    } catch (err) {
      console.warn("Panchangam computation error:", err);
    }
  }, [localObserver, homeObserver, selectedDate]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad    = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulseLoop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.06, duration: 1500, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,    duration: 1500, useNativeDriver: true }),
    ]));
    pulseLoop.start();

    return () => {
      pulseLoop.stop();
    };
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

  // Language-aware display values
  const isEn = lang === "en";
  const tithiVal   = isEn ? (TITHI_NAMES_EN[tithiIdx]    ?? p.tithi.name)    : p.tithi.name;
  const nakVal     = isEn ? (NAKSHATRA_NAMES_EN[p.nakshatra?.index ?? 0] ?? p.nakshatra.name) : p.nakshatra.name;
  const yogaVal    = isEn ? (YOGA_NAMES_EN[p.yoga?.index ?? 0]    ?? p.yoga.name)    : p.yoga.name;
  const karanaVal  = isEn ? (KARANA_NAMES_EN[p.karana?.index ?? 0] ?? p.karana.name) : p.karana.name;
  const varaName   = isEn ? (VARA_NAMES_EN[varaIdx] ?? p.vara.name) : p.vara.name;
  const pakshaName = isEn
    ? (p.tithi.paksha?.includes("శుక్ల") ? PAKSHA_EN.SHUKLA : PAKSHA_EN.KRISHNA)
    : p.tithi.paksha;
  const tithiEnd  = p.tithi.endsAt !== "—" ? (isEn ? `Until ${p.tithi.endsAt}` : `${p.tithi.endsAt} వరకు`) : undefined;
  const nakEnd    = p.nakshatra.endsAt !== "—" ? (isEn ? `Until ${p.nakshatra.endsAt}` : `${p.nakshatra.endsAt} వరకు`) : undefined;
  const yogaEnd   = p.yoga.endsAt !== "—" ? (isEn ? `Until ${p.yoga.endsAt}` : `${p.yoga.endsAt} వరకు`) : undefined;

  // Durmuhurtham: inauspicious ~24-min period based on day of week
  // Ghati offset from sunrise (1 ghati ≈ 24 min by convention)
  const DURM_GHATI: Record<number, number> = { 0:17, 1:6, 2:3, 3:5, 4:7, 5:4, 6:2 };
  const dmGhati = DURM_GHATI[varaIdx] ?? 7;
  const dmS = srMom.clone().add(dmGhati * 24, "minutes").format("h:mm A");
  const dmE = srMom.clone().add((dmGhati + 1) * 24, "minutes").format("h:mm A");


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
                {/* Language toggle */}
                <View style={s.langPill}>
                  <TouchableOpacity style={[s.langBtn, lang === "te" && s.langBtnActive]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setLang("te"); }}>
                    <Text style={[s.langTxt, lang === "te" && s.langTxtActive]}>తె</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.langBtn, lang === "en" && s.langBtnActive]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setLang("en"); }}>
                    <Text style={[s.langTxt, lang === "en" && s.langTxtActive]}>En</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity style={s.muteBtn} onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsMuted(m => !m);
                }}>
                  <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={14} color={Colors.gold} />
                </TouchableOpacity>
                <TouchableOpacity style={s.dateBadge} onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowDatePicker(true);
                }}>
                  <Text style={s.dateDay}>{moment(selectedDate).format("DD")}</Text>
                  <Text style={s.dateMon}>{moment(selectedDate).format("MMM").toUpperCase()}</Text>
                  <View style={s.datePick}>
                    <Ionicons name="calendar-outline" size={7} color="rgba(212,175,55,0.65)" />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* ══ ZONE A — Samvatsara Header Bar ══════════════════════════════════ */}
      <LinearGradient
        colors={["rgba(80,40,0,0.97)","rgba(160,110,10,0.97)","rgba(80,40,0,0.97)"]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={s.samvatsaraBar}
      >
        <View style={s.samvatsaraShine} />
        <Text style={s.samvatsaraName} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>
          {p.samvatsara} నామ సంవత్సరం
        </Text>
        <Text style={s.samvatsaraSub} allowFontScaling={false}>
          {[p.ayanam, p.rithu].filter(Boolean).join("  ·  ")}
        </Text>
      </LinearGradient>

      {/* ══ Zones B + C + D ══════════════════════════════════════════════════ */}
      <View style={[s.content, { paddingBottom: bottomPad + 2 }]}>

        {/* ── ZONE B — Pancha Anga Manuscript ──────────────────────────────── */}
        {/* Double-gold-line border: 0.5px outer + 1.5px inner = palm-leaf manuscript feel */}
        <View style={s.manuscriptOuter}>
          <View style={s.manuscriptInner}>
            <View style={s.zoneB}>
              {/* Left column */}
              <View style={s.limbCol}>
                <LimbCard lbl={isEn ? "Tithi" : "తిథి"} val={tithiVal} moon={tithiIdx}
                  sub={tithiEnd} glow />
                <View style={{ height: 3 }} />
                <LimbCard lbl={isEn ? "Nakshatra" : "నక్షత్రం"} val={nakVal} sub={nakEnd} />
              </View>

              {/* Center: embossed Vara circle */}
              <View style={s.varaCenter}>
                <VaraDeityIcon idx={varaIdx} size={70} />
                <Text style={s.varaCenterName} allowFontScaling={false}>{varaName}</Text>
                <View style={s.pakshaPill}>
                  <Text style={s.pakshaTxt} allowFontScaling={false}>{pakshaName}</Text>
                </View>
              </View>

              {/* Right column */}
              <View style={s.limbCol}>
                <LimbCard lbl={isEn ? "Yoga" : "యోగం"} val={yogaVal} sub={yogaEnd} />
                <View style={{ height: 3 }} />
                <LimbCard lbl={isEn ? "Karana" : "కరణం"} val={karanaVal} />
              </View>
            </View>
          </View>
        </View>

        {/* ── ZONE C — Muhurtham & Ghadia 2×2 Grid ─────────────────────────── */}
        <View style={s.zoneC}>
          <View style={s.gcRow}>
            {/* TL: Auspicious */}
            <View style={[s.gcCell, s.gcAusp]}>
              <View style={s.gcShine} />
              <View style={s.gcHead}>
                <SunBadge size={20} />
                <Text style={s.gcTitle} allowFontScaling={false}>{isEn ? "Auspicious" : "శుభ సమయం"}</Text>
              </View>
              <Text style={s.gcVal} allowFontScaling={false}>{brahma}</Text>
              <Text style={s.gcLbl} allowFontScaling={false}>{isEn ? "Brahma Muhurtam" : "బ్రహ్మ ముహూర్తం"}</Text>
              <Text style={[s.gcVal, { marginTop: 5 }]} allowFontScaling={false}>{abhiS}–{abhiE}</Text>
              <Text style={s.gcLbl} allowFontScaling={false}>{isEn ? "Abhijit" : "అభిజిత్"}</Text>
            </View>
            <View style={s.gcVDiv} />
            {/* TR: Solar */}
            <View style={[s.gcCell, s.gcSolar]}>
              <View style={s.gcShine} />
              <View style={s.gcHead}>
                <BreathingIcon name="weather-sunset-up" size={14} color="#FFB84A" />
                <Text style={s.gcTitle} allowFontScaling={false}>{isEn ? "Sunrise" : "సూర్యోదయం"}</Text>
              </View>
              <Text style={s.gcVal} allowFontScaling={false}>{p.sunrise}</Text>
              <View style={[s.gcHead, { marginTop: 6 }]}>
                <BreathingIcon name="weather-sunset-down" size={14} color="#FF8050" />
                <Text style={s.gcTitle} allowFontScaling={false}>{isEn ? "Sunset" : "సూర్యాస్తమయం"}</Text>
              </View>
              <Text style={s.gcVal} allowFontScaling={false}>{p.sunset}</Text>
            </View>
          </View>

          <View style={s.gcHDiv} />

          <View style={s.gcRow}>
            {/* BL: Rahu / Yama / Gulika */}
            <View style={[s.gcCell, s.gcBad]}>
              <View style={s.gcShine} />
              <View style={s.gcHead}>
                <BreathingIcon name="alert-circle-outline" size={14} color="#FF7060" />
                <Text style={[s.gcTitle, s.gcTitleBad]} allowFontScaling={false}>{isEn ? "Inauspicious" : "అశుభ సమయం"}</Text>
              </View>
              {[
                { lbl: isEn ? "Rahu" : "రాహు",   val: `${ina.rahuKaalam.start}–${ina.rahuKaalam.end}` },
                { lbl: isEn ? "Yama" : "యమ",     val: `${ina.yamagandam.start}–${ina.yamagandam.end}` },
                { lbl: isEn ? "Gulika" : "గులిక", val: `${ina.gulikaKaal.start}–${ina.gulikaKaal.end}` },
              ].map(({ lbl, val }) => (
                <View key={lbl} style={s.gcInline}>
                  <Text style={s.gcInlineLbl} allowFontScaling={false}>{lbl}</Text>
                  <Text style={[s.gcVal, s.gcValBad]} allowFontScaling={false}>{val}</Text>
                </View>
              ))}
            </View>
            <View style={s.gcVDiv} />
            {/* BR: Varjyam + Durmuhurtham */}
            <View style={[s.gcCell, s.gcBad]}>
              <View style={s.gcShine} />
              <View style={s.gcHead}>
                <MoonBadge size={20} />
                <Text style={[s.gcTitle, s.gcTitleBad]} allowFontScaling={false}>{isEn ? "Varjyam" : "వర్జ్యం"}</Text>
              </View>
              {local.varjyam && (
                <>
                  <Text style={[s.gcVal, s.gcValBad]} allowFontScaling={false}>
                    {local.varjyam.start}–{local.varjyam.end}
                  </Text>
                  <Text style={s.gcLbl} allowFontScaling={false}>{isEn ? "Varjyam" : "వర్జ్యం"}</Text>
                </>
              )}
              <Text style={[s.gcVal, s.gcValBad, { marginTop: local.varjyam ? 4 : 0 }]} allowFontScaling={false}>
                {dmS}–{dmE}
              </Text>
              <Text style={s.gcLbl} allowFontScaling={false}>{isEn ? "Durmuhurtam" : "దుర్ముహూర్తం"}</Text>
            </View>
          </View>
        </View>

        {/* ── ZONE D — Smart Link Bar ───────────────────────────────────────── */}
        <View style={s.smartBar}>
          {nextFest && (
            <View style={s.smartFest}>
              <MaterialCommunityIcons name="star-four-points" size={11} color={Colors.gold} />
              <Text style={s.smartFestTxt} numberOfLines={1} allowFontScaling={false}>
                {nextFest.name}
              </Text>
              <View style={s.festBadge}>
                <Text style={s.festBadgeTxt} allowFontScaling={false}>{festLabel}</Text>
              </View>
            </View>
          )}
          <View style={s.smartLinks}>
            <TouchableOpacity style={s.smartLink} activeOpacity={0.7}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowSankalpam(true); }}>
              <MaterialCommunityIcons name="hands-pray" size={14} color={Colors.gold} />
              <Text style={s.smartLinkTxt} allowFontScaling={false}>సంకల్పం</Text>
            </TouchableOpacity>
            <View style={s.smartDot} />
            <TouchableOpacity style={s.smartLink} activeOpacity={0.7}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/(tabs)/calendar"); }}>
              <MaterialCommunityIcons name="calendar-month-outline" size={14} color={Colors.gold} />
              <Text style={s.smartLinkTxt} allowFontScaling={false}>మాసం</Text>
            </TouchableOpacity>
            <View style={s.smartDot} />
            <TouchableOpacity style={s.smartLink} activeOpacity={0.7}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowDatePicker(true); }}>
              <MaterialCommunityIcons name="calendar-star" size={14} color={Colors.gold} />
              <Text style={s.smartLinkTxt} allowFontScaling={false}>తేదీ ఎంపిక</Text>
            </TouchableOpacity>
          </View>
        </View>

      </View>

      {/* ── Decorative border frame — pure overlay, zero layout impact ── */}
      <BorderFrame contentTop={topPad + 86} bottomPad={bottomPad} />

      {/* ── Date picker modal ── */}
      <DatePickerModal
        visible={showDatePicker}
        selected={selectedDate}
        onClose={() => setShowDatePicker(false)}
        onSelect={(d) => {
          setSelectedDate(d);
          loadData(d);
        }}
      />

      {/* ── Sankalpam modal ── */}
      <SankalpamModal
        visible={showSankalpam}
        onClose={() => setShowSankalpam(false)}
        p={p}
        label={local.label}
      />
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
  headerSub:     { fontFamily: F.ui400, fontSize: 10, color: "rgba(255,230,140,0.82)", marginTop: 0 },
  headerRight:   { flexDirection: "row", alignItems: "center", gap: 7 },
  muteBtn:       { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.5)",
                   borderWidth: 1, borderColor: "rgba(212,175,55,0.45)", justifyContent: "center", alignItems: "center" },
  dateBadge:     { width: 48, height: 48, borderRadius: 9, backgroundColor: "rgba(0,0,0,0.55)",
                   borderWidth: 1.5, borderColor: Colors.gold, justifyContent: "center", alignItems: "center" },
  dateDay:       { fontFamily: F.ui800, fontSize: 17, color: Colors.gold, lineHeight: 20, textAlign: "center" },
  dateMon:       { fontFamily: F.ui600, fontSize: 10, color: "rgba(255,215,0,0.70)", textAlign: "center" },
  datePick:      { alignItems: "center" },

  content:  { flex: 1, paddingHorizontal: 9, paddingTop: 5, gap: 7 },

  // ── ZONE A — Samvatsara bar
  samvatsaraBar:   { paddingHorizontal: 14, paddingVertical: 10, overflow: "hidden" },
  samvatsaraShine: { position: "absolute", top: 0, left: 0, right: 0, height: 1.5,
                     backgroundColor: "rgba(255,245,160,0.50)" },
  samvatsaraName:  { fontFamily: F.display, fontSize: 20, color: "#FFE870",
                     includeFontPadding: false, lineHeight: 24, textAlign: "center" },
  samvatsaraSub:   { fontFamily: F.te400, fontSize: 12, color: "rgba(255,215,140,0.80)",
                     includeFontPadding: false, lineHeight: 16, textAlign: "center", marginTop: 2 },

  // ── Language toggle pill
  langPill:      { flexDirection: "row", borderWidth: 1, borderColor: "rgba(212,175,55,0.70)",
                   borderRadius: 12, overflow: "hidden",
                   backgroundColor: "rgba(0,0,0,0.50)" },
  langBtn:       { paddingHorizontal: 9, paddingVertical: 5 },
  langBtnActive: { backgroundColor: "rgba(212,175,55,0.28)" },
  langTxt:       { fontFamily: F.ui600, fontSize: 11, color: "rgba(212,175,55,0.55)",
                   includeFontPadding: false },
  langTxtActive: { color: "#FFD700" },

  // ── ZONE B — double-gold-line palm-leaf manuscript border
  manuscriptOuter: { borderWidth: 0.5, borderColor: "rgba(212,175,55,0.40)", borderRadius: 12,
                     padding: 3 },
  manuscriptInner: { borderWidth: 1.5, borderColor: "rgba(212,175,55,0.70)", borderRadius: 9,
                     padding: 5, overflow: "hidden" },

  // ── ZONE B — Pancha Anga 3-column
  zoneB:       { flexDirection: "row", gap: 6 },
  limbCol:     { flex: 2, flexDirection: "column" },
  varaCenter:  { width: 94, alignItems: "center", justifyContent: "center", gap: 6 },
  varaCenterName: { fontFamily: F.display, fontSize: 24, color: "#FFD700",
                    includeFontPadding: false, lineHeight: 28, textAlign: "center",
                    textShadowColor: "rgba(212,175,55,0.35)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 5 },
  pakshaPill:  { backgroundColor: "rgba(212,175,55,0.16)", borderWidth: 1,
                 borderColor: "rgba(212,175,55,0.55)", borderRadius: 8,
                 paddingHorizontal: 7, paddingVertical: 3, alignSelf: "center" },
  pakshaTxt:   { fontFamily: F.te600, fontSize: 11, color: Colors.gold,
                 includeFontPadding: false, lineHeight: 14, textAlign: "center" },

  // ── ZONE C — Ghadia 2×2 grid
  zoneC:      { borderWidth: 1, borderColor: "rgba(212,175,55,0.22)", borderRadius: 10, overflow: "hidden" },
  gcRow:      { flexDirection: "row" },
  gcHDiv:     { height: 1, backgroundColor: "rgba(212,175,55,0.15)" },
  gcVDiv:     { width: 1, backgroundColor: "rgba(212,175,55,0.15)" },
  gcCell:     { flex: 1, paddingHorizontal: 10, paddingVertical: 10, overflow: "hidden" },
  gcShine:    { position: "absolute", top: 0, left: 0, right: 0, height: 1.5,
                backgroundColor: "rgba(255,245,160,0.28)" },
  gcAusp:     { backgroundColor: "rgba(10,30,8,0.90)" },
  gcSolar:    { backgroundColor: "rgba(40,18,0,0.90)" },
  gcBad:      { backgroundColor: "rgba(28,4,2,0.90)" },
  gcHead:     { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 },
  gcTitle:    { fontFamily: F.te600, fontSize: 11, color: "rgba(255,215,0,0.75)",
                includeFontPadding: false, lineHeight: 14 },
  gcTitleBad: { color: "rgba(255,100,80,0.80)" },
  gcVal:      { fontFamily: F.ui700, fontSize: 15, color: "#FFE060",
                includeFontPadding: false, lineHeight: 19 },
  gcValBad:   { color: "#FF8070" },
  gcLbl:      { fontFamily: F.te400, fontSize: 10, color: "rgba(255,195,120,0.65)",
                includeFontPadding: false, lineHeight: 13, marginTop: 1 },
  gcInline:   { marginBottom: 2 },
  gcInlineLbl:{ fontFamily: F.te400, fontSize: 10, color: "rgba(255,160,120,0.65)",
                includeFontPadding: false, lineHeight: 13 },

  // ── ZONE D — Smart link bar
  smartBar:      { gap: 3 },
  smartFest:     { flexDirection: "row", alignItems: "center", gap: 6,
                   backgroundColor: "rgba(10,3,0,0.75)", borderWidth: 1,
                   borderColor: "rgba(212,175,55,0.22)", borderRadius: 8,
                   paddingHorizontal: 10, paddingVertical: 5 },
  smartFestTxt:  { flex: 1, fontFamily: F.te600, fontSize: 12, color: "#FFE870",
                   includeFontPadding: false, lineHeight: 16 },
  smartLinks:    { flexDirection: "row", alignItems: "center", justifyContent: "center",
                   backgroundColor: "rgba(10,3,0,0.75)", borderWidth: 1,
                   borderColor: "rgba(212,175,55,0.22)", borderRadius: 8,
                   paddingVertical: 7, gap: 6 },
  smartLink:     { flexDirection: "row", alignItems: "center", gap: 5,
                   paddingHorizontal: 10 },
  smartLinkTxt:  { fontFamily: F.te600, fontSize: 11, color: Colors.gold,
                   includeFontPadding: false, lineHeight: 14 },
  smartDot:      { width: 3, height: 3, borderRadius: 1.5,
                   backgroundColor: "rgba(212,175,55,0.40)" },

  // ── Festival badge (shared by smartFest and potentially other uses)
  festBadge:    { backgroundColor: Colors.maroon, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 3 },
  festBadgeTxt: { fontFamily: F.ui600, fontSize: 9, color: Colors.gold },
});

// ── Date Picker styles ─────────────────────────────────────────────────────────
const dp = StyleSheet.create({
  backdrop:   { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.78)",
                justifyContent: "center", alignItems: "center" },
  sheet:      { backgroundColor: "#140303", borderWidth: 1.5,
                borderColor: "rgba(212,175,55,0.55)", borderRadius: 14,
                padding: 16, width: 308, zIndex: 1 },
  sheetHeader:{ flexDirection: "row", justifyContent: "space-between",
                alignItems: "center", marginBottom: 8 },
  sheetTitle: { fontFamily: F.te600, fontSize: 14, color: Colors.gold,
                includeFontPadding: false },

  yearRow:    { flexDirection: "row", alignItems: "center",
                justifyContent: "center", gap: 6, marginBottom: 2 },
  yBtn:       { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  yearTxt:    { fontFamily: F.ui600, fontSize: 11, color: "rgba(255,215,0,0.55)",
                letterSpacing: 2, minWidth: 42, textAlign: "center" },

  navRow:     { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  navBtn:     { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  navMonth:   { flex: 1, textAlign: "center", fontFamily: F.display, fontSize: 22,
                color: Colors.gold, includeFontPadding: false, lineHeight: 26 },

  // Each row (header + week rows) is a flex row; each cell gets flex:1
  weekRow:    { flexDirection: "row", marginBottom: 2 },
  dowTxt:     { flex: 1, textAlign: "center", fontFamily: F.ui600,
                fontSize: 10, color: "rgba(255,215,0,0.45)", letterSpacing: 0.3,
                paddingVertical: 4 },

  cell:       { flex: 1, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  cellSel:    { backgroundColor: Colors.gold, borderRadius: 22 },
  cellToday:  { borderWidth: 1, borderColor: Colors.gold, borderRadius: 22 },
  dayNum:     { fontFamily: F.ui600, fontSize: 13, color: "rgba(255,225,175,0.80)" },
  dayNumSel:  { color: "#140303", fontFamily: F.ui700 },
  dayNumToday:{ color: Colors.gold },
  festDot:    { width: 4, height: 4, borderRadius: 2,
                backgroundColor: Colors.gold, opacity: 0.75, marginTop: 1 },

  todayBtn:   { marginTop: 12, alignSelf: "center",
                backgroundColor: "rgba(212,175,55,0.10)", borderWidth: 1,
                borderColor: "rgba(212,175,55,0.45)", borderRadius: 8,
                paddingHorizontal: 28, paddingVertical: 7 },
  todayTxt:   { fontFamily: F.te600, fontSize: 12, color: Colors.gold,
                includeFontPadding: false },
});
