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

const HEADER_ART = require("@/assets/images/header_art.png");
const SUN_ICON = require("@/assets/images/sun_icon.png");
const DIYA_ICON = require("@/assets/images/diya_icon.png");

function GoldLine() {
  return (
    <View style={s.goldLine}>
      <View style={s.goldLineBar} />
      <Text style={s.goldLineDot}>❖</Text>
      <View style={s.goldLineBar} />
    </View>
  );
}

function LimbCell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={s.limbCell}>
      <Text style={s.limbLbl}>{label}</Text>
      <Text style={s.limbVal} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {sub ? <Text style={s.limbSub} numberOfLines={1}>{sub}</Text> : null}
    </View>
  );
}

function VDiv() {
  return <View style={s.vDiv} />;
}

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
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.06, duration: 1800, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
    ])).start();
  }, []);

  if (loading || !dualData) {
    return (
      <View style={[s.screen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted />
        <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />
        <View style={s.loadWrap}>
          <Animated.Image source={SUN_ICON} style={[s.loadSun, { transform: [{ scale: pulse }] }]} />
          <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 20 }} />
          <Text style={s.loadText}>పంచాంగం లెక్కిస్తోంది</Text>
          <Text style={s.loadSub}>Computing Panchangam…</Text>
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
  const abhiS = sr.clone().add(Math.floor(totalMin * 7 / 15), "minutes").format("h:mm A");
  const abhiE = sr.clone().add(Math.ceil(totalMin * 8 / 15), "minutes").format("h:mm A");

  const festDays = nextFest ? moment(nextFest.date).diff(moment().startOf("day"), "days") : null;
  const festLabel = festDays === 0 ? "ఈ రోజు!" : festDays === 1 ? "రేపు" : `${festDays} రోజులు`;

  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />

      {/* ── Header with Kalamkari art ── */}
      <View style={{ paddingTop: topPad }}>
        <ImageBackground source={HEADER_ART} style={s.headerArt} resizeMode="cover">
          <LinearGradient
            colors={["rgba(10,0,0,0.62)", "rgba(50,0,0,0.50)", "rgba(10,0,0,0.72)"]}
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
                  <Text style={s.dateBadgeDay}>{moment().format("DD")}</Text>
                  <Text style={s.dateBadgeMon}>{moment().format("MMM").toUpperCase()}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </ImageBackground>
      </View>

      {/* ── Main content — dark floating panels ── */}
      <View style={[s.content, { paddingBottom: bottomPad + 4 }]}>

        {/* ── Vara / Date panel ── */}
        <View style={s.varaPanel}>
          <View style={s.varaRow}>
            <Text style={s.varaName}>{p.vara.name}</Text>
            <View style={s.pakshaPill}>
              <Text style={s.pakshaTxt}>{p.tithi.paksha} పక్షం</Text>
            </View>
          </View>
          <Text style={s.varaDate}>{moment(p.date).format("DD MMMM YYYY")}
            {p.masam ? ` · ${p.masam}` : ""}</Text>
        </View>

        <GoldLine />

        {/* ── Pancha Limbs (3×2 grid) ── */}
        <View style={s.limbPanel}>
          <View style={s.limbRow}>
            <LimbCell label="తిథి" value={p.tithi.name}
              sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell label="నక్షత్రం" value={p.nakshatra.name}
              sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
            <VDiv />
            <LimbCell label="యోగం" value={p.yoga.name}
              sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
          </View>
          <View style={s.limbHDiv} />
          <View style={s.limbRow}>
            <LimbCell label="కరణం" value={p.karana.name} />
            <VDiv />
            <LimbCell label="వారం" value={p.vara.name} />
            <VDiv />
            <LimbCell label="మాసం" value={p.masam || "—"} />
          </View>
        </View>

        <GoldLine />

        {/* ── Sun section with Surya icon ── */}
        <View style={s.sunPanel}>
          <Image source={SUN_ICON} style={s.suryaIcon} />
          <View style={s.sunInfo}>
            <View style={s.sunRow}>
              <MaterialCommunityIcons name="weather-sunset-up" size={16} color="#FFA040" />
              <Text style={s.sunLabel}>సూర్యోదయం</Text>
              <Text style={s.sunTime}>{p.sunrise}</Text>
            </View>
            <View style={[s.sunRow, { marginTop: 4 }]}>
              <MaterialCommunityIcons name="weather-sunset-down" size={16} color="#C06020" />
              <Text style={s.sunLabel}>సూర్యాస్తమయం</Text>
              <Text style={s.sunTime}>{p.sunset}</Text>
            </View>
          </View>
        </View>

        <GoldLine />

        {/* ── Auspicious / Inauspicious times with Diya ── */}
        <View style={s.timesPanel}>
          <Image source={DIYA_ICON} style={s.diyaIcon} />
          <View style={s.timesContent}>
            {/* Shubha */}
            <Text style={s.timesHeading}>శుభ సమయములు</Text>
            <View style={s.timesCells}>
              <View style={s.timeCell}>
                <Text style={s.timeCellLabel}>బ్రహ్మ ముహూర్తం</Text>
                <Text style={s.timeCellVal}>{brahma}</Text>
              </View>
              <View style={s.timeCell}>
                <Text style={s.timeCellLabel}>అభిజిత్ ముహూ</Text>
                <Text style={s.timeCellVal}>{abhiS}–{abhiE}</Text>
              </View>
            </View>
            {/* Ashubha */}
            <Text style={[s.timesHeading, s.timesHeadingD]}>అశుభ సమయములు</Text>
            <View style={s.timesCells}>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.timeCellLabel, s.timeCellLabelD]}>రాహు కాలం</Text>
                <Text style={[s.timeCellVal, s.timeCellValD]}>{ina.rahuKaalam.start}–{ina.rahuKaalam.end}</Text>
              </View>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.timeCellLabel, s.timeCellLabelD]}>యమగండం</Text>
                <Text style={[s.timeCellVal, s.timeCellValD]}>{ina.yamagandam.start}–{ina.yamagandam.end}</Text>
              </View>
              <View style={[s.timeCell, s.timeCellD]}>
                <Text style={[s.timeCellLabel, s.timeCellLabelD]}>గులిక కాలం</Text>
                <Text style={[s.timeCellVal, s.timeCellValD]}>{ina.gulikaKaal.start}–{ina.gulikaKaal.end}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Festival strip ── */}
        {nextFest && (
          <>
            <GoldLine />
            <View style={s.festPanel}>
              <MaterialCommunityIcons name="star-four-points" size={16} color={Colors.gold} />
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

const PANEL = {
  backgroundColor: "rgba(12,2,2,0.82)",
  borderWidth: 1,
  borderColor: "rgba(212,175,55,0.28)",
  borderRadius: 12,
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0A0000" },
  dim: { backgroundColor: "rgba(0,0,0,0.52)" },

  /* Loading */
  loadWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadSun: { width: 100, height: 100, borderRadius: 50 },
  loadText: { fontFamily: "Ramabhadra_400Regular", fontSize: 20, color: Colors.gold, marginTop: 16 },
  loadSub: { fontFamily: "Poppins_400Regular", fontSize: 11, color: "rgba(255,215,0,0.5)", marginTop: 4 },

  /* Header */
  headerArt: { width: "100%", height: 90 },
  headerOverlay: { flex: 1, paddingHorizontal: 16, justifyContent: "center" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 26, color: "#FFD700",
    textShadowColor: "rgba(0,0,0,0.9)", textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 6,
  },
  headerSub: {
    fontFamily: "Poppins_400Regular", fontSize: 9, color: "rgba(255,235,150,0.85)", marginTop: 1,
    textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  muteBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(212,175,55,0.5)",
    justifyContent: "center", alignItems: "center",
  },
  dateBadge: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.5)", borderWidth: 1.5, borderColor: Colors.gold,
    justifyContent: "center", alignItems: "center",
  },
  dateBadgeDay: { fontFamily: "Poppins_800ExtraBold", fontSize: 16, color: Colors.gold, lineHeight: 18 },
  dateBadgeMon: { fontFamily: "Poppins_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)" },

  /* Content */
  content: { flex: 1, paddingHorizontal: 10, paddingTop: 6, justifyContent: "space-between" },

  /* Gold line */
  goldLine: { flexDirection: "row", alignItems: "center", marginVertical: 3 },
  goldLineBar: { flex: 1, height: 1, backgroundColor: "rgba(212,175,55,0.35)" },
  goldLineDot: { fontSize: 10, color: "rgba(212,175,55,0.7)", marginHorizontal: 8 },

  /* Vara panel */
  varaPanel: { ...PANEL, paddingHorizontal: 14, paddingVertical: 10 },
  varaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  varaName: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 32, color: "#FFD700",
    textShadowColor: "rgba(255,215,0,0.4)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8,
  },
  pakshaPill: {
    backgroundColor: "rgba(212,175,55,0.18)", borderWidth: 1, borderColor: Colors.gold,
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
  },
  pakshaTxt: { fontFamily: "HindGuntur_600SemiBold", fontSize: 11, color: Colors.gold },
  varaDate: { fontFamily: "HindGuntur_600SemiBold", fontSize: 13, color: "rgba(255,220,150,0.85)", marginTop: 3 },

  /* Limb panel */
  limbPanel: { ...PANEL, overflow: "hidden" },
  limbRow: { flexDirection: "row" },
  limbHDiv: { height: 1, backgroundColor: "rgba(212,175,55,0.18)", marginHorizontal: 12 },
  limbCell: { flex: 1, alignItems: "center", paddingVertical: 8, paddingHorizontal: 4 },
  vDiv: { width: 1, backgroundColor: "rgba(212,175,55,0.2)", alignSelf: "stretch" },
  limbLbl: { fontFamily: "HindGuntur_700Bold", fontSize: 9, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, textAlign: "center" },
  limbVal: { fontFamily: "Ramabhadra_400Regular", fontSize: 17, color: "#FFE97A", marginTop: 2, textAlign: "center" },
  limbSub: { fontFamily: "HindGuntur_400Regular", fontSize: 8, color: "rgba(255,200,100,0.6)", marginTop: 1, textAlign: "center" },

  /* Sun panel */
  sunPanel: { ...PANEL, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, gap: 12 },
  suryaIcon: { width: 58, height: 58, borderRadius: 29, borderWidth: 1.5, borderColor: "rgba(255,200,80,0.5)" },
  sunInfo: { flex: 1 },
  sunRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sunLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 10, color: "rgba(255,200,100,0.8)", flex: 1 },
  sunTime: { fontFamily: "Poppins_700Bold", fontSize: 15, color: "#FFE060" },

  /* Times panel */
  timesPanel: { ...PANEL, flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 10, paddingVertical: 8, gap: 10 },
  diyaIcon: { width: 52, height: 52, borderRadius: 8 },
  timesContent: { flex: 1 },
  timesHeading: { fontFamily: "HindGuntur_700Bold", fontSize: 9, color: "rgba(255,215,0,0.6)", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 },
  timesHeadingD: { color: "rgba(255,100,80,0.7)", marginTop: 5 },
  timesCells: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
  timeCell: {
    backgroundColor: "rgba(212,175,55,0.12)", borderWidth: 1, borderColor: "rgba(212,175,55,0.3)",
    borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, alignItems: "center", minWidth: 78,
  },
  timeCellD: { backgroundColor: "rgba(180,20,20,0.15)", borderColor: "rgba(220,80,60,0.35)" },
  timeCellLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.7)", textTransform: "uppercase" },
  timeCellLabelD: { color: "rgba(255,130,110,0.8)" },
  timeCellVal: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: "#FFE060", marginTop: 1 },
  timeCellValD: { color: "#FF8070" },

  /* Festival */
  festPanel: {
    ...PANEL,
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: "rgba(30,10,0,0.85)",
    borderColor: "rgba(212,175,55,0.45)",
  },
  festName: { flex: 1, fontFamily: "HindGuntur_600SemiBold", fontSize: 14, color: "#FFE97A" },
  festBadge: { backgroundColor: Colors.maroon, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  festBadgeTxt: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: Colors.gold },
});
