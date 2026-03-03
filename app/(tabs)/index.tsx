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
import { getDualPanchangam, getUpcomingFestivals } from "@/lib/PanchangEngine";
import Colors from "@/constants/colors";

Dimensions.get("window");

function Sep() {
  return (
    <View style={s.sep}>
      <View style={s.sepLine} />
      <Text style={s.sepDot}>✦</Text>
      <View style={s.sepLine} />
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

function VDiv() {
  return <View style={s.vDiv} />;
}

function InlineRow({
  icon, label, left, right, leftDanger, rightDanger,
}: {
  icon: string; label: string;
  left: { name: string; value: string };
  right?: { name: string; value: string };
  leftDanger?: boolean; rightDanger?: boolean;
}) {
  return (
    <View style={s.inlineRow}>
      <View style={s.inlineTag}>
        <MaterialCommunityIcons name={icon as any} size={10} color={Colors.gold} />
        <Text style={s.inlineTagText}>{label}</Text>
      </View>
      <View style={s.inlineCells}>
        <View style={[s.inlineCell, leftDanger && s.inlineCellDanger]}>
          <Text style={[s.inlineCellLabel, leftDanger && s.inlineCellLabelD]}>{left.name}</Text>
          <Text style={[s.inlineCellVal, leftDanger && s.inlineCellValD]}>{left.value}</Text>
        </View>
        {right && (
          <View style={[s.inlineCell, rightDanger && s.inlineCellDanger]}>
            <Text style={[s.inlineCellLabel, rightDanger && s.inlineCellLabelD]}>{right.name}</Text>
            <Text style={[s.inlineCellVal, rightDanger && s.inlineCellValD]}>{right.value}</Text>
          </View>
        )}
      </View>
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
    const data = getDualPanchangam(new Date(), localObserver, homeObserver);
    setDualData(data);
    const fests = getUpcomingFestivals(1);
    setNextFest(fests[0] || null);
  }, [localObserver, homeObserver]);

  useEffect(() => { loadData(); }, [loadData]);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(shimmer, { toValue: 1, duration: 2500, useNativeDriver: true }),
      Animated.timing(shimmer, { toValue: 0, duration: 2500, useNativeDriver: true }),
    ])).start();
  }, []);
  const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0, 0.22] });

  if (loading || !dualData) {
    return (
      <View style={[s.loadingScreen, { paddingTop: topPad }]}>
        <BackgroundVideo isMuted />
        <View style={[StyleSheet.absoluteFill, s.dimmer]} pointerEvents="none" />
        <MaterialCommunityIcons name="weather-sunset-up" size={44} color={Colors.gold} />
        <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 16 }} />
        <Text style={s.loadingText}>పంచాంగం లెక్కిస్తోంది</Text>
      </View>
    );
  }

  const { local } = dualData;
  const p = local.panchang;
  const ina = local.inauspicious;
  const sr = moment(p.sunrise, "hh:mm A");
  const ss = moment(p.sunset, "hh:mm A");
  const totalMin = ss.diff(sr, "minutes");
  const brahma = sr.clone().subtract(96, "minutes").format("h:mm");
  const abhiS = sr.clone().add(Math.floor(totalMin * 7 / 15), "minutes").format("h:mm");
  const abhiE = sr.clone().add(Math.ceil(totalMin * 8 / 15), "minutes").format("h:mm");

  const festDays = nextFest ? moment(nextFest.date).diff(moment().startOf("day"), "days") : null;
  const festLabel = festDays === 0 ? "ఈ రోజు!" : festDays === 1 ? "రేపు" : `${festDays}రో`;

  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={s.screen}>
      <BackgroundVideo isMuted={isMuted} />
      <View style={[StyleSheet.absoluteFill, s.dimmer]} pointerEvents="none" />

      {/* Header — tight single row */}
      <LinearGradient
        colors={["rgba(70,0,0,0.97)", "rgba(120,0,0,0.85)"]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.header, { paddingTop: topPad + 6 }]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#FFD700", opacity: shimmerOpacity }]} pointerEvents="none" />
        <View style={s.headerRow}>
          <View>
            <Text style={s.headerTitle}>తెలుగు దర్శిని</Text>
            <Text style={s.headerSub}>Panchangam · {local.label}</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity style={s.muteBtn} onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setIsMuted(m => !m);
            }}>
              <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={14} color={Colors.gold} />
            </TouchableOpacity>
            <View style={s.dateBadge}>
              <Text style={s.dateBadgeDay}>{moment().format("DD")}</Text>
              <Text style={s.dateBadgeMon}>{moment().format("MMM").toUpperCase()}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Full-height card */}
      <View style={[s.cardWrap, { paddingBottom: bottomPad + 4 }]}>
        <LinearGradient
          colors={["#7A5500", "#FFD700", "#C8A000", "#FFD700", "#7A5500"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={s.cardBorder}
        >
          <View style={s.cardInner}>

            {/* Vara + Paksha + Date on one block */}
            <View style={s.varaBlock}>
              <View style={s.varaRow}>
                <Text style={s.varaText}>{p.vara.name}</Text>
                <View style={s.pakshaPill}>
                  <Text style={s.pakshaPillText}>{p.tithi.paksha}</Text>
                </View>
              </View>
              <Text style={s.dateText}>{moment(p.date).format("DD MMMM YYYY")} · {p.masam || ""}</Text>
            </View>

            <Sep />

            {/* 5 Limbs — 2 rows, full-width */}
            <View style={s.limbGrid}>
              <LimbCell label="తిథి" value={p.tithi.name}
                sub={p.tithi.endsAt !== "—" ? `${p.tithi.endsAt} వరకు` : undefined} />
              <VDiv />
              <LimbCell label="నక్షత్రం" value={p.nakshatra.name}
                sub={p.nakshatra.endsAt !== "—" ? `${p.nakshatra.endsAt} వరకు` : undefined} />
              <VDiv />
              <LimbCell label="యోగం" value={p.yoga.name}
                sub={p.yoga.endsAt !== "—" ? `${p.yoga.endsAt} వరకు` : undefined} />
            </View>
            <View style={s.limbGrid}>
              <LimbCell label="కరణం" value={p.karana.name} />
              <VDiv />
              <LimbCell label="వారం" value={p.vara.name} />
              <VDiv />
              {/* Sunrise/Sunset inline */}
              <View style={s.limbCell}>
                <Text style={s.limbLabel}>సూర్యోదయం · అస్తమయం</Text>
                <Text style={s.sunTimes}>{p.sunrise} – {p.sunset}</Text>
              </View>
            </View>

            <Sep />

            {/* Auspicious — label + 2 chips on one line */}
            <InlineRow
              icon="white-balance-sunny" label="శుభ"
              left={{ name: "బ్రహ్మ ముహూ", value: brahma }}
              right={{ name: "అభిజిత్", value: `${abhiS}–${abhiE}` }}
            />

            <Sep />

            {/* Inauspicious — two rows of 2 */}
            <InlineRow
              icon="alert-circle-outline" label="అశుభ"
              left={{ name: "రాహు కాలం", value: `${ina.rahuKaalam.start}–${ina.rahuKaalam.end}` }}
              right={{ name: "యమగండం", value: `${ina.yamagandam.start}–${ina.yamagandam.end}` }}
              leftDanger rightDanger
            />
            <View style={s.inaRow2}>
              <View style={[s.inlineCell, s.inlineCellDanger, { flex: 1 }]}>
                <Text style={[s.inlineCellLabel, s.inlineCellLabelD]}>గులిక కాలం</Text>
                <Text style={[s.inlineCellVal, s.inlineCellValD]}>{ina.gulikaKaal.start}–{ina.gulikaKaal.end}</Text>
              </View>
              {local.varjyam && (
                <View style={[s.inlineCell, s.inlineCellDanger, { flex: 1 }]}>
                  <Text style={[s.inlineCellLabel, s.inlineCellLabelD]}>వర్జ్యం</Text>
                  <Text style={[s.inlineCellVal, s.inlineCellValD]}>{local.varjyam.start}–{local.varjyam.end}</Text>
                </View>
              )}
            </View>

            {nextFest && (
              <>
                <Sep />
                <View style={s.festRow}>
                  <MaterialCommunityIcons name="star-crescent" size={12} color={Colors.maroon} />
                  <Text style={s.festName} numberOfLines={1}>{nextFest.name}</Text>
                  <View style={s.festPill}>
                    <Text style={s.festPillText}>{festLabel}</Text>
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
  screen: { flex: 1, backgroundColor: "#0E0000" },
  dimmer: { backgroundColor: "rgba(0,0,0,0.48)" },

  loadingScreen: {
    flex: 1, backgroundColor: "#0E0000", overflow: "hidden",
    justifyContent: "center", alignItems: "center",
  },
  loadingText: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 18, color: Colors.gold, marginTop: 12,
    textShadowColor: "rgba(212,175,55,0.8)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10,
  },

  /* Header */
  header: { paddingHorizontal: 16, paddingBottom: 8, overflow: "hidden" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 22, color: "#FFD700",
    textShadowColor: "rgba(255,215,0,0.7)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10,
  },
  headerSub: { fontFamily: "Poppins_400Regular", fontSize: 9, color: "rgba(255,215,0,0.55)", marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 7 },
  muteBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(212,175,55,0.35)",
    justifyContent: "center", alignItems: "center",
  },
  dateBadge: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1.5, borderColor: Colors.gold,
    justifyContent: "center", alignItems: "center",
  },
  dateBadgeDay: { fontFamily: "Poppins_800ExtraBold", fontSize: 15, color: Colors.gold, lineHeight: 17 },
  dateBadgeMon: { fontFamily: "Poppins_600SemiBold", fontSize: 8, color: "rgba(255,215,0,0.65)" },

  /* Card */
  cardWrap: { flex: 1, paddingHorizontal: 10, paddingTop: 6 },
  cardBorder: { flex: 1, borderRadius: 18, padding: 2 },
  cardInner: {
    flex: 1, backgroundColor: "rgba(255,250,222,0.97)",
    borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10,
    justifyContent: "space-between",
  },

  /* Vara block */
  varaBlock: {},
  varaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  varaText: {
    fontFamily: "Ramabhadra_400Regular", fontSize: 24, color: Colors.maroon,
    textShadowColor: "rgba(128,0,0,0.2)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  pakshaPill: {
    backgroundColor: Colors.maroon, borderRadius: 8,
    paddingHorizontal: 9, paddingVertical: 2,
  },
  pakshaPillText: { fontFamily: "HindGuntur_700Bold", fontSize: 10, color: Colors.gold },
  dateText: { fontFamily: "HindGuntur_600SemiBold", fontSize: 12, color: "#4A0000", marginTop: 1 },

  /* Separator */
  sep: { flexDirection: "row", alignItems: "center", marginVertical: 5 },
  sepLine: { flex: 1, height: 0.8, backgroundColor: "rgba(180,140,0,0.4)" },
  sepDot: { fontFamily: "Poppins_400Regular", fontSize: 9, color: "rgba(180,140,0,0.6)", marginHorizontal: 7 },

  /* Limb grid */
  limbGrid: { flexDirection: "row", alignItems: "flex-start" },
  limbCell: { flex: 1, alignItems: "center", paddingVertical: 3 },
  vDiv: { width: 1, backgroundColor: "rgba(128,0,0,0.15)", alignSelf: "stretch", marginVertical: 2 },
  limbLabel: { fontFamily: "HindGuntur_700Bold", fontSize: 8, color: Colors.maroon, textTransform: "uppercase", letterSpacing: 0.3, textAlign: "center" },
  limbValue: { fontFamily: "Ramabhadra_400Regular", fontSize: 14, color: "#1A0000", marginTop: 1, textAlign: "center" },
  limbSub: { fontFamily: "HindGuntur_400Regular", fontSize: 7.5, color: "#777", marginTop: 1, textAlign: "center" },
  sunTimes: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: "#2D0808", marginTop: 2, textAlign: "center" },

  /* Inline row (label + cell pairs) */
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  inlineTag: {
    flexDirection: "column", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.maroon, borderRadius: 6,
    paddingHorizontal: 5, paddingVertical: 4, width: 36,
  },
  inlineTagText: { fontFamily: "HindGuntur_700Bold", fontSize: 7.5, color: Colors.gold, marginTop: 2, textAlign: "center" },
  inlineCells: { flex: 1, flexDirection: "row", gap: 6 },
  inlineCell: {
    flex: 1, backgroundColor: "rgba(212,175,55,0.1)", borderWidth: 1,
    borderColor: "rgba(212,175,55,0.35)", borderRadius: 7,
    paddingHorizontal: 7, paddingVertical: 4, alignItems: "center",
  },
  inlineCellDanger: { backgroundColor: "rgba(128,0,0,0.06)", borderColor: "rgba(128,0,0,0.22)" },
  inlineCellLabel: { fontFamily: "HindGuntur_600SemiBold", fontSize: 8, color: "#6B3A00", textTransform: "uppercase" },
  inlineCellLabelD: { color: "#8B0000" },
  inlineCellVal: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: "#2D0808", marginTop: 1 },
  inlineCellValD: { color: "#8B0000" },

  inaRow2: { flexDirection: "row", gap: 6, marginTop: 5 },

  /* Festival */
  festRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(128,0,0,0.07)", borderRadius: 7,
    paddingHorizontal: 9, paddingVertical: 5,
  },
  festName: { flex: 1, fontFamily: "HindGuntur_600SemiBold", fontSize: 12, color: "#2D0808" },
  festPill: { backgroundColor: Colors.maroon, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2 },
  festPillText: { fontFamily: "Poppins_600SemiBold", fontSize: 9, color: Colors.gold },
});
