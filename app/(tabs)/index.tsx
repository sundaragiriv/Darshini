import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Dimensions,
} from "react-native";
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

const { width: SCREEN_W } = Dimensions.get("window");

function GoldDivider() {
  return (
    <View style={s.goldDivider}>
      <View style={s.goldDividerLine} />
      <Ionicons name="star" size={10} color={Colors.gold} style={{ marginHorizontal: 8 }} />
      <View style={s.goldDividerLine} />
    </View>
  );
}

function DataRow({ label, value, endTime, highlight }: {
  label: string; value: string; endTime?: string; highlight?: boolean;
}) {
  return (
    <View style={[s.dataRow, highlight && s.dataRowHighlight]}>
      <Text style={s.dataLabel}>{label}</Text>
      <View style={s.dataValueWrap}>
        <Text style={s.dataValue}>{value}</Text>
        {endTime && endTime !== "—" && (
          <Text style={s.dataEndTime}>{endTime} వరకు</Text>
        )}
      </View>
    </View>
  );
}

function PanchangCard({ dualData }: { dualData: any }) {
  const { isPro } = useUser();
  if (!dualData) return null;
  const { local, home } = dualData;

  return (
    <View style={[s.card, s.cardShadow]}>
      <View style={s.cardHeader}>
        <View>
          <Text style={s.cardHeaderDay}>{local.panchang.vara.name}</Text>
          <Text style={s.cardHeaderDate}>
            {moment(local.panchang.date).format("DD MMMM YYYY")}
          </Text>
        </View>
        <View style={s.pakshaBadge}>
          <Text style={s.pakshaBadgeText}>{local.panchang.tithi.paksha}</Text>
        </View>
      </View>

      <GoldDivider />

      <View style={s.dualColumns}>
        <View style={s.column}>
          <View style={s.columnHeader}>
            <Ionicons name="location" size={12} color={Colors.maroon} />
            <Text style={s.columnLabel}> {local.label}</Text>
          </View>
          <Text style={s.sunTime}>
            {local.panchang.sunrise}  —  {local.panchang.sunset}
          </Text>
          <DataRow label="తిథి" value={local.panchang.tithi.name} endTime={local.panchang.tithi.endsAt} />
          <DataRow label="నక్షత్రం" value={local.panchang.nakshatra.name} endTime={local.panchang.nakshatra.endsAt} />
          <DataRow label="యోగం" value={local.panchang.yoga.name} endTime={local.panchang.yoga.endsAt} />
          <DataRow label="కరణం" value={local.panchang.karana.name} />
        </View>

        <View style={s.verticalDivider} />

        <View style={s.column}>
          <View style={s.columnHeader}>
            <Ionicons name="home" size={12} color={Colors.maroon} />
            <Text style={s.columnLabel}> {home.label}</Text>
          </View>
          {isPro ? (
            <>
              <Text style={s.sunTime}>
                {home.panchang.sunrise}  —  {home.panchang.sunset}
              </Text>
              <DataRow label="తిథి" value={home.panchang.tithi.name} endTime={home.panchang.tithi.endsAt} />
              <DataRow label="నక్షత్రం" value={home.panchang.nakshatra.name} endTime={home.panchang.nakshatra.endsAt} />
              <DataRow label="యోగం" value={home.panchang.yoga.name} endTime={home.panchang.yoga.endsAt} />
              <DataRow label="కరణం" value={home.panchang.karana.name} />
            </>
          ) : (
            <View style={s.proLock}>
              <Ionicons name="lock-closed" size={28} color={Colors.maroon} />
              <Text style={s.proLockText}>ప్రో వెర్షన్{"\n"}అవసరం</Text>
              <Text style={s.proLockSub}>Settings లో అప్‌గ్రేడ్ చేయండి</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function MuhurthamCard({ dualData }: { dualData: any }) {
  if (!dualData) return null;
  const { local } = dualData;

  return (
    <View style={[s.card, s.cardShadow]}>
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>ముహూర్తాలు</Text>
        <Text style={s.sectionSubtitle}>Inauspicious Periods</Text>
      </View>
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

function FestivalRow({ fest, isLast }: { fest: any; isLast: boolean }) {
  const festDate = moment(fest.date);
  const daysAway = festDate.diff(moment().startOf("day"), "days");
  const isToday = daysAway === 0;
  const isTomorrow = daysAway === 1;

  return (
    <View style={[s.festivalRow, isToday && s.festivalRowToday, !isLast && s.festivalRowBorder]}>
      <View style={[s.festDateBadge, isToday && s.festDateBadgeToday]}>
        <Text style={s.festDateDay}>{festDate.format("DD")}</Text>
        <Text style={s.festDateMonth}>{festDate.format("MMM")}</Text>
      </View>
      <View style={s.festDetails}>
        <Text style={s.festNameTe}>{fest.name}</Text>
      </View>
      <View style={s.festCountdown}>
        {isToday ? (
          <Text style={s.festCountdownToday}>ఈ రోజు!</Text>
        ) : isTomorrow ? (
          <Text style={s.festCountdownSoon}>రేపు</Text>
        ) : (
          <Text style={s.festCountdownDays}>{daysAway}d</Text>
        )}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { localObserver, homeObserver, loading } = useUser();
  const [dualData, setDualData] = useState<any>(null);
  const [festivals, setFestivals] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadData();
    setRefreshing(false);
  }, [loadData]);

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;

  if (loading || !dualData) {
    return (
      <View style={[s.loadingScreen, { paddingTop: topPad }]}>
        <View style={s.loadingOrnament}>
          <MaterialCommunityIcons name="weather-sunset-up" size={48} color={Colors.gold} />
        </View>
        <ActivityIndicator size="large" color={Colors.gold} style={{ marginTop: 20 }} />
        <Text style={s.loadingText}>పంచాంగం లెక్కిస్తోంది</Text>
        <Text style={s.loadingSubText}>Computing Panchangam…</Text>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <View style={[s.headerBanner, { paddingTop: topPad + 12 }]}>
        <View style={s.headerRow}>
          <View>
            <Text style={s.headerTitle}>తెలుగు దర్శిని</Text>
            <Text style={s.headerSubtitle}>Telugu Panchangam</Text>
          </View>
          <View style={s.headerDateBadge}>
            <Text style={s.headerDateDay}>{moment().format("DD")}</Text>
            <Text style={s.headerDateMonth}>{moment().format("MMM")}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={s.scrollBody}
        contentContainerStyle={[
          s.scrollContent,
          Platform.OS === "web" && { paddingBottom: 34 },
        ]}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.gold}
            colors={[Colors.maroon]}
          />
        }
      >
        <PanchangCard dualData={dualData} />
        <MuhurthamCard dualData={dualData} />

        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>రాబోయే పండగలు</Text>
            <Text style={s.sectionSubtitle}>Upcoming Festivals</Text>
          </View>
          <GoldDivider />
          {festivals.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="calendar-outline" size={32} color={Colors.gray} />
              <Text style={s.emptyText}>రాబోయే పండగలు లేవు</Text>
            </View>
          ) : (
            festivals.map((f, idx) => (
              <FestivalRow key={f.date + f.nameEn} fest={f} isLast={idx === festivals.length - 1} />
            ))
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.cream },
  loadingScreen: {
    flex: 1,
    backgroundColor: Colors.maroon,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingOrnament: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(212,175,55,0.3)",
  },
  loadingText: {
    color: Colors.gold,
    fontSize: 20,
    fontFamily: "Poppins_700Bold",
    marginTop: 20,
  },
  loadingSubText: {
    color: Colors.goldLight,
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    marginTop: 4,
    opacity: 0.8,
  },

  headerBanner: {
    backgroundColor: Colors.maroon,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 2,
    borderBottomColor: Colors.gold,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 34,
    fontFamily: "Ramabhadra_400Regular",
    color: "#FFD700",
    textShadowColor: "rgba(212, 175, 55, 0.85)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.goldLight,
    marginTop: 2,
  },
  headerDateBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1.5,
    borderColor: Colors.gold,
    justifyContent: "center",
    alignItems: "center",
  },
  headerDateDay: {
    fontSize: 20,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.gold,
    lineHeight: 22,
  },
  headerDateMonth: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.goldLight,
    textTransform: "uppercase",
  },

  scrollBody: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 0 },

  card: {
    backgroundColor: "rgba(255, 251, 230, 0.97)",
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: Colors.gold,
  },
  cardShadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 22,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  cardHeaderDay: {
    fontSize: 20,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
  },
  cardHeaderDate: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 1,
  },
  pakshaBadge: {
    backgroundColor: Colors.maroon,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pakshaBadgeText: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.gold,
  },

  goldDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  goldDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.goldPale,
  },

  sectionHeader: { marginBottom: 4 },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 1,
  },

  dualColumns: { flexDirection: "row" },
  column: { flex: 1, paddingHorizontal: 2 },
  columnHeader: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  columnLabel: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.maroon,
  },
  sunTime: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    textAlign: "center",
    marginBottom: 6,
  },
  verticalDivider: {
    width: 1,
    backgroundColor: Colors.goldPale,
    marginHorizontal: 6,
  },

  dataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 6,
    marginVertical: 1,
  },
  dataRowHighlight: { backgroundColor: "#FFF0F0" },
  dataLabel: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.maroon,
    minWidth: 52,
  },
  dataValueWrap: { flex: 1, alignItems: "flex-end" },
  dataValue: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.black,
    textAlign: "right",
  },
  dataEndTime: {
    fontSize: 9,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 1,
  },

  proLock: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
    opacity: 0.7,
  },
  proLockText: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
    textAlign: "center",
    marginTop: 8,
  },
  proLockSub: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 4,
    textAlign: "center",
  },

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
    borderBottomColor: Colors.goldPale,
  },
  festDateBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.maroon,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  festDateBadgeToday: { backgroundColor: Colors.gold },
  festDateDay: {
    fontSize: 16,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.white,
  },
  festDateMonth: {
    fontSize: 9,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.goldLight,
    textTransform: "uppercase",
  },
  festDetails: { flex: 1 },
  festNameTe: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: Colors.black,
  },
  festCountdown: { marginLeft: 8, alignItems: "center" },
  festCountdownToday: {
    fontSize: 11,
    fontFamily: "Poppins_700Bold",
    color: Colors.gold,
  },
  festCountdownSoon: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.maroonLight,
  },
  festCountdownDays: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
  },

  emptyState: { paddingVertical: 20, alignItems: "center", gap: 8 },
  emptyText: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
  },
});
