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
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image as ExpoImage } from "expo-image";
import BackgroundVideo from "@/components/BackgroundVideo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { useUser } from "@/context/UserContext";
import { getDualPanchangam, getUpcomingFestivals, getFestivalsForMonth } from "@/lib/PanchangEngine";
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
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const insets  = useSafeAreaInsets();

  const loadData = useCallback((forDate: Date = selectedDate) => {
    if (!localObserver) return;
    const data = getDualPanchangam(forDate, localObserver, homeObserver);
    setDualData(data);
    setNextFest((getUpcomingFestivals(1) || [])[0] || null);
  }, [localObserver, homeObserver, selectedDate]);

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

      {/* ── Content panels ── */}
      <View style={[s.content, { paddingBottom: bottomPad + 2 }]}>

        {/* ── Pancha Anga — all 5 elements in one panel ── */}
        <GradPanel style={s.panchaCard}>
          {/* Vara row: deity icon + vara name + paksha */}
          <View style={s.varaRow1}>
            <VaraDeityIcon idx={varaIdx} size={48} />
            <View style={s.varaMid}>
              <Text style={s.varaName} allowFontScaling={false}>{p.vara.name}</Text>
              <Text style={s.deityName} allowFontScaling={false}>{VARA_DATA[varaIdx]?.name}</Text>
            </View>
            <View style={s.pakshaPill}>
              <Text style={s.pakshaTxt} allowFontScaling={false}>{p.tithi.paksha}</Text>
            </View>
          </View>

          {/* Cultural context: samvatsara · masam · ayanam · rithu */}
          <Text style={s.cultureTxt} numberOfLines={1} allowFontScaling={false}>
            {[p.samvatsara, p.masam, p.ayanam, p.rithu].filter(Boolean).join("  ·  ")}
          </Text>

          {/* Separator before the 4 limbs */}
          <View style={s.panchaSep} />

          {/* Row 1: Tithi | Nakshatra */}
          <View style={s.limbGridRow}>
            <LimbCell lbl="తిథి" val={p.tithi.name} moon={tithiIdx}
              sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
            <VLine />
            <LimbCell lbl="నక్షత్ర" val={p.nakshatra.name}
              sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
          </View>
          <HLine />
          {/* Row 2: Yoga | Karana */}
          <View style={s.limbGridRow}>
            <LimbCell lbl="యోగ" val={p.yoga.name}
              sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
            <VLine />
            <LimbCell lbl="కరణ" val={p.karana.name} />
          </View>
        </GradPanel>

        {/* ── Sky panel ── */}
        <SkyPanel sunrise={p.sunrise} sunset={p.sunset} srH={srH} ssH={ssH} />

        {/* ── Times panel ── */}
        <GradPanel style={s.timesPanel}>
          {/* Diya watermark — subtle background, bottom-right */}
          <ExpoImage source={DIYA_ICON} placeholder={{ blurhash: DIYA_BLURHASH }}
            contentFit="contain" transition={400}
            style={s.diyaBg} pointerEvents="none" />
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
              { lbl: "రాహు కాలం",   val: `${ina.rahuKaalam.start}–${ina.rahuKaalam.end}` },
              { lbl: "యమగండం",     val: `${ina.yamagandam.start}–${ina.yamagandam.end}` },
              { lbl: "గులిక కాలం", val: `${ina.gulikaKaal.start}–${ina.gulikaKaal.end}` },
              ...(local.varjyam ? [{ lbl: "వర్జ్యం", val: `${local.varjyam.start}–${local.varjyam.end}` }] : []),
            ].map(({ lbl, val }) => (
              <View key={lbl} style={[s.timeChip, s.timeChipBad]}>
                <Text style={[s.chipLbl, s.chipLblBad]}>{lbl}</Text>
                <Text style={[s.chipVal, s.chipValBad]}>{val}</Text>
              </View>
            ))}
          </View>
        </GradPanel>

        {/* ── Festival strip ── */}
        {nextFest && (
          <>
            <GradPanel style={s.festPanel}>
              <MaterialCommunityIcons name="star-four-points" size={13} color={Colors.gold} />
              <Text style={s.festName} numberOfLines={1}>{nextFest.name}</Text>
              <View style={s.festBadge}>
                <Text style={s.festBadgeTxt}>{festLabel}</Text>
              </View>
            </GradPanel>
          </>
        )}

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
  datePick:      { alignItems: "center", marginTop: 1 },

  content:  { flex: 1, paddingHorizontal: 9, paddingTop: 4, justifyContent: "space-between" },

  // ── Pancha Anga card (merged Vara + 4 limbs)
  panchaCard:  { paddingHorizontal: 11, paddingTop: 9, paddingBottom: 0, overflow: "hidden" },
  panchaSep:   { height: 1, backgroundColor: "rgba(212,175,55,0.14)",
                 marginVertical: 7, marginHorizontal: -11 },
  limbGridRow: { flexDirection: "row" },

  // ── Vara card (legacy name kept for varaRow1 etc)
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
  cultureTxt:{ fontFamily: F.te400, fontSize: 10, color: "rgba(255,195,120,0.60)",
               includeFontPadding: false, lineHeight: 13, marginTop: 5 },

  // ── Limb panel
  limbPanel: { overflow: "hidden" },
  limbRow:   { flexDirection: "row" },
  hDiv:      { height: 1, backgroundColor: "rgba(212,175,55,0.15)", marginHorizontal: 8 },

  // ── Times panel
  timesPanel: { paddingHorizontal: 9, paddingVertical: 8, overflow: "hidden" },
  diyaBg:     { position: "absolute", right: -14, bottom: -14, width: 116, height: 116, opacity: 0.08 },
  timesHd:    { fontFamily: F.te700, fontSize: 9, color: "rgba(255,215,0,0.60)",
                letterSpacing: 0.3, marginBottom: 5, includeFontPadding: false, lineHeight: 12 },
  timesHdBad: { color: "rgba(255,85,65,0.70)", marginTop: 6 },
  timeCells:  { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  timeChip:   { backgroundColor: "rgba(212,175,55,0.09)", borderWidth: 1, borderColor: "rgba(212,175,55,0.26)",
                borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, alignItems: "center", minWidth: 76 },
  timeChipBad:{ backgroundColor: "rgba(150,15,15,0.14)", borderColor: "rgba(210,65,45,0.32)" },
  chipLbl:    { fontFamily: F.te600, fontSize: 9, color: "rgba(255,215,0,0.70)",
                includeFontPadding: false, lineHeight: 12, textAlign: "center" },
  chipLblBad: { color: "rgba(255,130,110,0.80)" },
  chipVal:    { fontFamily: F.ui600, fontSize: 11.5, color: "#FFE050", marginTop: 2, includeFontPadding: false },
  chipValBad: { color: "#FF8068" },

  // ── Festival
  festPanel:    { flexDirection: "row", alignItems: "center", gap: 8,
                  paddingHorizontal: 11, paddingVertical: 7 },
  festName:     { flex: 1, fontFamily: F.te600, fontSize: 13.5, color: "#FFE870",
                  includeFontPadding: false, lineHeight: 17 },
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
