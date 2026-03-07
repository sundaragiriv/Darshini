import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import moment from "moment-timezone";
import { useUser } from "@/context/UserContext";
import { getDualPanchangam, getFestivalsForMonth } from "@/lib/PanchangEngine";
import Colors from "@/constants/colors";
import PanchangCalendar from "@/PanchangCalendar";

const { width: SCREEN_W } = Dimensions.get("window");

const MONTHS_TE = [
  "జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్",
  "జూలై", "ఆగష్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్",
];

const WEEK_DAYS_TE = ["ఆ", "సో", "మం", "బు", "గు", "శు", "శ"];

function GoldDivider() {
  return (
    <View style={s.goldDivider}>
      <View style={s.goldDividerLine} />
      <Ionicons name="star" size={10} color={Colors.gold} style={{ marginHorizontal: 8 }} />
      <View style={s.goldDividerLine} />
    </View>
  );
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.dataRow}>
      <Text style={s.dataLabel}>{label}</Text>
      <Text style={s.dataValue}>{value}</Text>
    </View>
  );
}

function FestivalRow({ fest, isLast }: { fest: any; isLast: boolean }) {
  const festDate = moment(fest.date);
  const daysAway = festDate.diff(moment().startOf("day"), "days");
  const isToday = daysAway === 0;

  return (
    <View style={[s.festivalRow, isToday && s.festivalRowToday, !isLast && s.festivalRowBorder]}>
      <View style={[s.festDateBadge, isToday && s.festDateBadgeToday]}>
        <Text style={s.festDateDay}>{festDate.format("DD")}</Text>
        <Text style={s.festDateMonth}>{festDate.format("MMM")}</Text>
      </View>
      <View style={s.festDetails}>
        <Text style={s.festNameTe}>{fest.name}</Text>
        <Text style={s.festNameEn}>{fest.nameEn}</Text>
      </View>
      {daysAway >= 0 && (
        <Text style={[s.festCountdown, isToday && { color: Colors.gold }]}>
          {isToday ? "ఈ రోజు!" : `${daysAway}d`}
        </Text>
      )}
    </View>
  );
}

export default function CalendarScreen() {
  const { localObserver } = useUser();
  const insets = useSafeAreaInsets();
  const now = moment();

  const [viewMode, setViewMode] = useState<"grid" | "wall">("grid");
  const [selectedMonth, setSelectedMonth] = useState(now.month() + 1);
  const [selectedYear, setSelectedYear] = useState(now.year());
  const [monthFestivals, setMonthFestivals] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(now.date());
  const [selectedDayPanchang, setSelectedDayPanchang] = useState<any>(null);

  useEffect(() => {
    setMonthFestivals(getFestivalsForMonth(selectedYear, selectedMonth));
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (localObserver) {
      try {
        const d = new Date(selectedYear, selectedMonth - 1, selectedDate);
        const p = getDualPanchangam(d, localObserver);
        setSelectedDayPanchang(p);
      } catch (err) {
        console.warn("Panchangam computation error:", err);
      }
    }
  }, [selectedDate, selectedMonth, selectedYear, localObserver]);

  const daysInMonth = moment(`${selectedYear}-${selectedMonth}`, "YYYY-M").daysInMonth();
  const firstDayOfWeek = moment(`${selectedYear}-${selectedMonth}-01`, "YYYY-M-DD").day();

  const prevMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(y => y - 1);
    } else {
      setSelectedMonth(m => m - 1);
    }
    setSelectedDate(1);
  };

  const nextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(y => y + 1);
    } else {
      setSelectedMonth(m => m + 1);
    }
    setSelectedDate(1);
  };

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;
  const cellSize = Math.floor((SCREEN_W - 64) / 7);

  return (
    <View style={s.screen}>
      <View style={[s.headerBanner, { paddingTop: topPad + 12 }]}>
        <Text style={s.headerTitle}>పంచాంగ దర్శిని</Text>
        <View style={s.viewToggle}>
          <TouchableOpacity
            style={[s.viewToggleBtn, viewMode === "grid" && s.viewToggleBtnActive]}
            onPress={() => { Haptics.selectionAsync(); setViewMode("grid"); }}
            activeOpacity={0.8}
          >
            <Ionicons name="grid-outline" size={14} color={viewMode === "grid" ? Colors.cream : Colors.gold} />
            <Text style={[s.viewToggleText, viewMode === "grid" && s.viewToggleTextActive]}>గ్రిడ్</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.viewToggleBtn, viewMode === "wall" && s.viewToggleBtnActive]}
            onPress={() => { Haptics.selectionAsync(); setViewMode("wall"); }}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={14} color={viewMode === "wall" ? Colors.cream : Colors.gold} />
            <Text style={[s.viewToggleText, viewMode === "wall" && s.viewToggleTextActive]}>అగ్రహారం</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={s.scrollBody}
        contentContainerStyle={[
          s.scrollContent,
          Platform.OS === "web" && { paddingBottom: 34 },
        ]}
        contentInsetAdjustmentBehavior="automatic"
      >
        {viewMode === "wall" ? (
          <PanchangCalendar observer={localObserver} />
        ) : null}

        {viewMode === "grid" ? (
        <View style={s.monthSelector}>
          <TouchableOpacity onPress={prevMonth} style={s.monthArrow} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={22} color={Colors.maroon} />
          </TouchableOpacity>
          <Text style={s.monthName}>
            {MONTHS_TE[selectedMonth - 1]} {selectedYear}
          </Text>
          <TouchableOpacity onPress={nextMonth} style={s.monthArrow} activeOpacity={0.7}>
            <Ionicons name="chevron-forward" size={22} color={Colors.maroon} />
          </TouchableOpacity>
        </View>
        ) : null}

        {viewMode === "grid" ? (
        <View style={[s.card, s.cardShadow]}>
          <View style={s.calWeekRow}>
            {WEEK_DAYS_TE.map((d, i) => (
              <Text key={i} style={[s.calWeekDay, { width: cellSize }, i === 0 && { color: Colors.danger }]}>
                {d}
              </Text>
            ))}
          </View>

          <View style={s.calGrid}>
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <View key={`e-${i}`} style={{ width: cellSize, height: 44 }} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected = day === selectedDate;
              const isToday =
                day === now.date() &&
                selectedMonth === now.month() + 1 &&
                selectedYear === now.year();
              const hasFestival = monthFestivals.some(
                (f) => parseInt(f.date.split("-")[2], 10) === day
              );

              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    s.calCell,
                    { width: cellSize, height: 44 },
                    isSelected && s.calCellSelected,
                    isToday && !isSelected && s.calCellToday,
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedDate(day);
                  }}
                  activeOpacity={0.7}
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
        ) : null}

        {selectedDayPanchang && viewMode === "grid" && (
          <View style={[s.card, s.cardShadow]}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>
                {selectedDate} {MONTHS_TE[selectedMonth - 1]}
              </Text>
              <Text style={s.sectionSubtitle}>
                {selectedDayPanchang.local.panchang.vara.name}
              </Text>
            </View>
            <GoldDivider />
            <DataRow label="తిథి" value={selectedDayPanchang.local.panchang.tithi.name} />
            <DataRow label="పక్షం" value={selectedDayPanchang.local.panchang.tithi.paksha} />
            <DataRow label="నక్షత్రం" value={selectedDayPanchang.local.panchang.nakshatra.name} />
            <DataRow label="యోగం" value={selectedDayPanchang.local.panchang.yoga.name} />
            <DataRow label="కరణం" value={selectedDayPanchang.local.panchang.karana.name} />
            <DataRow label="సూర్యోదయం" value={selectedDayPanchang.local.panchang.sunrise} />
            <DataRow label="సూర్యాస్తమయం" value={selectedDayPanchang.local.panchang.sunset} />
          </View>
        )}

        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>{MONTHS_TE[selectedMonth - 1]} పండగలు</Text>
            <Text style={s.sectionSubtitle}>Festivals This Month</Text>
          </View>
          <GoldDivider />
          {monthFestivals.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="calendar-outline" size={28} color={Colors.gray} />
              <Text style={s.emptyText}>ఈ నెలలో పండగలు లేవు</Text>
            </View>
          ) : (
            monthFestivals.map((f, idx) => (
              <FestivalRow key={f.date + f.nameEn} fest={f} isLast={idx === monthFestivals.length - 1} />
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
  headerBanner: {
    backgroundColor: Colors.maroon,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 2,
    borderBottomColor: Colors.gold,
  },
  headerTitle: {
    fontSize: 32,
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
  viewToggle: {
    flexDirection: "row",
    marginTop: 12,
    backgroundColor: "rgba(0,0,0,0.25)",
    borderRadius: 8,
    padding: 3,
    alignSelf: "flex-start",
  },
  viewToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  viewToggleBtnActive: {
    backgroundColor: Colors.maroon,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  viewToggleText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.gold,
  },
  viewToggleTextActive: {
    color: Colors.cream,
  },
  scrollBody: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 0 },

  monthSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  monthArrow: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: Colors.goldPale,
  },
  monthName: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
  },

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

  calWeekRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 6,
  },
  calWeekDay: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.maroon,
  },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 2,
  },
  calCellSelected: {
    backgroundColor: Colors.maroon,
    borderRadius: 12,
  },
  calCellToday: {
    borderWidth: 1.5,
    borderColor: Colors.gold,
    borderRadius: 12,
  },
  calCellText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.black,
  },
  calCellTextSelected: {
    fontFamily: "Poppins_700Bold",
    color: Colors.white,
  },
  calCellTextToday: {
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
  },
  calFestivalDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gold,
    position: "absolute",
    bottom: 5,
  },

  dataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.goldPale,
  },
  dataLabel: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.maroon,
  },
  dataValue: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.black,
    textAlign: "right",
    flex: 1,
    marginLeft: 8,
  },

  festivalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  festivalRowToday: { backgroundColor: "#FFF5E6", borderRadius: 10 },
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
  festNameEn: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 2,
  },
  festCountdown: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginLeft: 8,
  },

  emptyState: { paddingVertical: 20, alignItems: "center", gap: 8 },
  emptyText: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
  },

  danger: { color: Colors.danger },
});
