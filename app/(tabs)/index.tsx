import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Dimensions,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import BackgroundVideo from "@/components/BackgroundVideo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { useUser } from "@/context/UserContext";
import {
  getDualPanchangam,
  getUpcomingFestivals,
} from "@/lib/PanchangEngine";
import Colors from "@/constants/colors";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

function OrnamentDivider({ light = false }: { light?: boolean }) {
  const c = light ? "rgba(212,175,55,0.4)" : Colors.gold;
  return (
    <View style={s.ornDivider}>
      <View style={[s.ornLine, { backgroundColor: c }]} />
      <Text style={[s.ornStar, { color: c }]}>✦</Text>
      <View style={[s.ornLine, { backgroundColor: c }]} />
    </View>
  );
}

function LimbCell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={s.limbCell}>
      <Text style={s.limbLabel}>{label}</Text>
      <Text style={s.limbValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {sub ? <Text style={s.limbSub} numberOfLines={1}>{sub}</Text> : null}
    </View>
  );
}

function TimeChip({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return (
    <View style={[s.timeChip, danger && s.timeChipDanger]}>
      <Text style={[s.timeChipLabel, danger && s.timeChipLabelDanger]}>{label}</Text>
      <Text style={[s.timeChipValue, danger && s.timeChipValueDanger]}>{value}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState<any>(null);
  const [nextFest, setNextFest] = useState<any>(null);
  const [isMuted, setIsMuted] = useState(true);
  const insets = useSafeAreaInsets();

  const loadData = useCallback(() => {
    if (!localObserver) return;
    const today = new Date();
    const data = getDualPanchangam(today, localObserver, homeObserver);
    setDualData(data);
    const fests = getUpcomingFestivals(1);
    setNextFest(fests[0] || null);
  }, [localObserver, homeObserver]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 2500, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 2500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0, 0.25] });

  if (loading || !dualData) {
    return (
      <View style={[s.loadingScreen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted={true} />
        <View style={[StyleSheet.absoluteFill, s.videoDimmer]} pointerEvents="none" />
        <View style={s.loadingOrnament}>
          <MaterialCommunityIcons name="weather-sunset-up" size={48} color={Colors.gold} />
        </View>
        <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 20 }} />
        <Text style={s.loadingText}>పంచాంగం లెక్కిస్తోంది</Text>
        <Text style={s.loadingSubText}>Computing Panchangam…</Text>
      </View>
    );
  }

  const { local } = dualData;
  const p = local.panchang;
  const inauspicious = local.inauspicious;

  const srMoment = moment(p.sunrise, "hh:mm A");
  const ssMoment = moment(p.sunset, "hh:mm A");
  const totalMin = ssMoment.diff(srMoment, "minutes");
  const brahmaMuhu = srMoment.clone().subtract(96, "minutes").format("h:mm A");
  const abhijitStart = srMoment.clone().add(Math.floor(totalMin * 7 / 15), "minutes").format("h:mm A");
  const abhijitEnd = srMoment.clone().add(Math.ceil(totalMin * 8 / 15), "minutes").format("h:mm A");

  const festDaysAway = nextFest
    ? moment(nextFest.date).diff(moment().startOf("day"), "days")
    : null;
  const festLabel = festDaysAway === 0 ? "ఈ రోజు!" : festDaysAway === 1 ? "రేపు" : `${festDaysAway} రోజులు`;

  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.videoDimmer]} pointerEvents="none" />

      {/* ── Header ── */}
      <LinearGradient
        colors={["rgba(80,0,0,0.95)", "rgba(128,0,0,0.82)"]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.header, { paddingTop: topPad + 10 }]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, s.headerShimmer, { opacity: shimmerOpacity }]} pointerEvents="none" />
        <View style={s.headerInner}>
          <View>
            <Text style={s.headerTitle}>తెలుగు దర్శిని</Text>
            <Text style={s.headerSub}>Telugu Dharsini · Panchangam</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity style={s.muteBtn} onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setIsMuted(m => !m);
            }}>
              <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={16} color={Colors.gold} />
            </TouchableOpacity>
            <View style={s.dateBadge}>
              <Text style={s.dateBadgeDay}>{moment().format("DD")}</Text>
              <Text style={s.dateBadgeMon}>{moment().format("MMM").toUpperCase()}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* ── Rich Cultural Card ── */}
      <View style={[s.cardWrap, { paddingBottom: bottomPad + 8 }]}>
        <LinearGradient
          colors={["#8B6914", "#FFD700", "#D4AF37", "#FFD700", "#8B6914"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={s.cardBorder}
        >
          <View style={s.cardInner}>

            {/* ── Vara + Date ── */}
            <View style={s.varaRow}>
              <Text style={s.varaName}>{p.vara.name}</Text>
              <View style={s.pakshaPill}>
                <Text style={s.pakshaPillText}>{p.tithi.paksha}</Text>
              </View>
            </View>
            <Text style={s.cardDate}>{moment(p.date).format("DD MMMM YYYY")}</Text>
            <Text style={s.cardDateEn}>{local.label}</Text>

            <OrnamentDivider />

            {/* ── Five Limbs Grid ── */}
            <View style={s.limbGrid}>
              <LimbCell label="తిథి" value={p.tithi.name} sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
              <View style={s.limbVDiv} />
              <LimbCell label="నక్షత్రం" value={p.nakshatra.name} sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
            </View>
            <View style={s.limbRow2}>
              <LimbCell label="యోగం" value={p.yoga.name} sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
              <View style={s.limbVDiv} />
              <LimbCell label="కరణం" value={p.karana.name} />
              <View style={s.limbVDiv} />
              <LimbCell label="వారం" value={p.vara.name.slice(0, 4)} />
            </View>

            <OrnamentDivider light />

            {/* ── Sun Strip ── */}
            <View style={s.sunStrip}>
              <View style={s.sunItem}>
                <MaterialCommunityIcons name="weather-sunset-up" size={18} color="#FF8C00" />
                <Text style={s.sunLabel}>సూర్యోదయం</Text>
                <Text style={s.sunTime}>{p.sunrise}</Text>
              </View>
              <View style={s.sunDash}><Text style={s.sunDashText}>✦</Text></View>
              <View style={s.sunItem}>
                <MaterialCommunityIcons name="weather-sunset-down" size={18} color="#B8600B" />
                <Text style={s.sunLabel}>సూర్యాస్తమయం</Text>
                <Text style={s.sunTime}>{p.sunset}</Text>
              </View>
            </View>

            <OrnamentDivider light />

            {/* ── Auspicious Times ── */}
            <Text style={s.sectionLabel}>శుభ సమయములు</Text>
            <View style={s.chipRow}>
              <TimeChip label="బ్రహ్మ ముహూ" value={brahmaMuhu} />
              <TimeChip label="అభిజిత్" value={`${abhijitStart}–${abhijitEnd}`} />
            </View>

            <OrnamentDivider light />

            {/* ── Inauspicious Times ── */}
            <Text style={s.sectionLabel}>అశుభ సమయములు</Text>
            <View style={s.chipRow}>
              <TimeChip danger label="రాహు" value={`${inauspicious.rahuKaalam.start}–${inauspicious.rahuKaalam.end}`} />
              <TimeChip danger label="యమ" value={`${inauspicious.yamagandam.start}–${inauspicious.yamagandam.end}`} />
              <TimeChip danger label="గులిక" value={`${inauspicious.gulikaKaal.start}–${inauspicious.gulikaKaal.end}`} />
            </View>

            {/* ── Festival Strip ── */}
            {nextFest && (
              <>
                <OrnamentDivider light />
                <View style={s.festStrip}>
                  <MaterialCommunityIcons name="star-crescent" size={14} color={Colors.gold} />
                  <Text style={s.festName} numberOfLines={1}>{nextFest.name}</Text>
                  <View style={s.festBadge}>
                    <Text style={s.festBadgeText}>{festLabel}</Text>
                  </View>
                </View>
              </>
            )}

          </View>
        </LinearGradient>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#1A0000" },

  loadingScreen: {
    flex: 1, backgroundColor: "#1A0000",
    justifyContent: "center", alignItems: "center", paddingHorizontal: 24, overflow: "hidden",
  },
  videoDimmer: { backgroundColor: "rgba(0,0,0,0.50)" },
  loadingOrnament: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: "rgba(255,255,255,0.07)",
    justifyContent: "center", alignItems: "center",
    borderWidth: 2, borderColor: "rgba(212,175,55,0.3)",
  },
  loadingText: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 22,
    color: Colors.gold, marginTop: 18,
    textShadowColor: "rgba(212,175,55,0.8)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12,
  },
  loadingSubText: { fontFamily: "Poppins_400Regular", fontSize: 12, color: "rgba(255,215,0,0.5)", marginTop: 4 },

  /* Header */
  header: { paddingHorizontal: 18, paddingBottom: 12, overflow: "hidden" },
  headerShimmer: { backgroundColor: "#FFD700" },
  headerInner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 28, color: "#FFD700",
    textShadowColor: "rgba(212,175,55,0.9)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12,
  },
  headerSub: { fontFamily: "Poppins_400Regular", fontSize: 10, color: "rgba(255,215,0,0.6)", marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  muteBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1, borderColor: "rgba(212,175,55,0.4)",
    justifyContent: "center", alignItems: "center",
  },
  dateBadge: {
    width: 46, height: 46, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1.5, borderColor: Colors.gold,
    justifyContent: "center", alignItems: "center",
  },
  dateBadgeDay: { fontFamily: "Poppins_800ExtraBold", fontSize: 18, color: Colors.gold, lineHeight: 20 },
  dateBadgeMon: { fontFamily: "Poppins_600SemiBold", fontSize: 9, color: "rgba(255,215,0,0.7)" },

  /* Card wrap */
  cardWrap: { flex: 1, paddingHorizontal: 14, paddingTop: 10, justifyContent: "center" },
  cardBorder: { borderRadius: 20, padding: 2.5 },
  cardInner: {
    backgroundColor: "rgba(255, 250, 225, 0.97)",
    borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12,
  },

  /* Vara row */
  varaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  varaName: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 26, color: Colors.maroon,
    textShadowColor: "rgba(128,0,0,0.3)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  pakshaPill: {
    backgroundColor: Colors.maroon, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  pakshaPillText: { fontFamily: "HindGuntur_700Bold", fontSize: 11, color: Colors.gold },

  cardDate: { fontFamily: "HindGuntur_600SemiBold", fontSize: 14, color: "#4A0000", marginTop: 1 },
  cardDateEn: { fontFamily: "Poppins_400Regular", fontSize: 10, color: Colors.gray, marginTop: 1 },

  /* Ornament divider */
  ornDivider: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
  ornLine: { flex: 1, height: 0.8 },
  ornStar: { fontFamily: "Poppins_400Regular", fontSize: 10, marginHorizontal: 8 },

  /* Limb grid */
  limbGrid: { flexDirection: "row", alignItems: "flex-start", marginBottom: 4 },
  limbRow2: { flexDirection: "row", alignItems: "flex-start" },
  limbCell: { flex: 1, alignItems: "center", paddingVertical: 4 },
  limbVDiv: { width: 1, backgroundColor: "rgba(128,0,0,0.2)", alignSelf: "stretch", marginVertical: 2 },
  limbLabel: { fontFamily: "HindGuntur_700Bold", fontSize: 9, color: Colors.maroon, textTransform: "uppercase", letterSpacing: 0.5 },
  limbValue: { fontFamily: "Ramabhadra_400Regular", fontSize: 15, color: "#1A0000", marginTop: 2, textAlign: "center" },
  limbSub: { fontFamily: "HindGuntur_400Regular", fontSize: 8, color: Colors.gray, marginTop: 1, textAlign: "center" },

  /* Sun strip */
  sunStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-around" },
  sunItem: { alignItems: "center", gap: 2 },
  sunLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 9, color: Colors.maroon },
  sunTime: { fontFamily: "Poppins_700Bold", fontSize: 13, color: "#2D0808" },
  sunDash: { alignItems: "center" },
  sunDashText: { color: Colors.gold, fontSize: 16 },

  /* Section label */
  sectionLabel: {
    fontFamily: "HindGuntur_700Bold", fontSize: 10, color: Colors.maroon,
    textTransform: "uppercase", letterSpacing: 1, marginBottom: 5,
  },

  /* Time chips */
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 2 },
  timeChip: {
    flex: 1, minWidth: 80, backgroundColor: "rgba(212,175,55,0.1)",
    borderWidth: 1, borderColor: "rgba(212,175,55,0.4)",
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, alignItems: "center",
  },
  timeChipDanger: { backgroundColor: "rgba(128,0,0,0.06)", borderColor: "rgba(128,0,0,0.25)" },
  timeChipLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 8, color: Colors.maroon, textTransform: "uppercase" },
  timeChipLabelDanger: { color: "#8B0000" },
  timeChipValue: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: "#2D0808", marginTop: 1 },
  timeChipValueDanger: { color: "#8B0000" },

  /* Festival strip */
  festStrip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(128,0,0,0.06)",
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
  },
  festName: { flex: 1, fontFamily: "HindGuntur_600SemiBold", fontSize: 12, color: "#2D0808" },
  festBadge: {
    backgroundColor: Colors.maroon, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  festBadgeText: { fontFamily: "Poppins_600SemiBold", fontSize: 9, color: Colors.gold },
});
