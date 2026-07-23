import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useUser } from "@/context/UserContext";
import Colors from "@/constants/colors";

function GoldDivider() {
  return (
    <View style={s.goldDivider}>
      <View style={s.goldDividerLine} />
      <Ionicons name="star" size={10} color={Colors.gold} style={{ marginHorizontal: 8 }} />
      <View style={s.goldDividerLine} />
    </View>
  );
}

function SettingRow({ children }: { children: React.ReactNode }) {
  return <View style={s.settingRow}>{children}</View>;
}

export default function SettingsScreen() {
  const {
    isPro,
    localObserver,
    homeObserver,
    notifPrefs,
    upgradeToPro,
    updateNotifPrefs,
  } = useUser();
  const insets = useSafeAreaInsets();

  const handleUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "ప్రో వెర్షన్",
      "Unlock dual-timezone sync, remove ads, and enable home screen widgets.\n\nThis is a demo — tap Confirm to simulate upgrade.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: () => { upgradeToPro(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
      ]
    );
  };

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;

  return (
    <View style={s.screen}>
      <View style={[s.headerBanner, { paddingTop: topPad + 12 }]}>
        <Text style={s.headerTitle}>అమరికలు</Text>
        <Text style={s.headerSubtitle}>Settings</Text>
      </View>

      <ScrollView
        style={s.scrollBody}
        contentContainerStyle={[
          s.scrollContent,
          Platform.OS === "web" && { paddingBottom: 34 },
        ]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>ఖాతా స్థితి</Text>
            <Text style={s.sectionSubtitle}>Account Status</Text>
          </View>
          <GoldDivider />

          <SettingRow>
            <View style={s.settingLabelWrap}>
              <Text style={s.settingLabel}>Plan</Text>
            </View>
            <View style={[s.badge, isPro ? s.badgePro : s.badgeFree]}>
              <Text style={s.badgeText}>{isPro ? "PRO" : "FREE"}</Text>
            </View>
          </SettingRow>

          {!isPro && (
            <TouchableOpacity style={s.upgradeBtn} onPress={handleUpgrade} activeOpacity={0.8}>
              <Ionicons name="star" size={18} color={Colors.gold} />
              <View style={{ marginLeft: 10 }}>
                <Text style={s.upgradeBtnText}>ప్రో కు అప్‌గ్రేడ్ చేయండి</Text>
                <Text style={s.upgradeBtnSub}>Upgrade to Pro</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.gold} style={{ marginLeft: "auto" }} />
            </TouchableOpacity>
          )}

          {isPro && (
            <View style={s.proActiveRow}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={s.proActiveText}>ప్రో యాక్టివ్ — అన్ని సౌకర్యాలు అందుబాటులో ఉన్నాయి</Text>
            </View>
          )}
        </View>

        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>స్థానం</Text>
            <Text style={s.sectionSubtitle}>Location</Text>
          </View>
          <GoldDivider />

          <SettingRow>
            <View style={s.settingLabelWrap}>
              <Ionicons name="location" size={15} color={Colors.maroon} />
              <Text style={[s.settingLabel, { marginLeft: 6 }]}>Local</Text>
            </View>
            <Text style={s.settingValue} numberOfLines={1}>
              {localObserver?.label || "Detecting…"}
            </Text>
          </SettingRow>

          <SettingRow>
            <View style={s.settingLabelWrap}>
              <Ionicons name="home" size={15} color={Colors.maroon} />
              <Text style={[s.settingLabel, { marginLeft: 6 }]}>Home</Text>
            </View>
            <Text style={s.settingValue}>{homeObserver.label}</Text>
          </SettingRow>

          {localObserver && (
            <Text style={s.settingCoords}>
              {localObserver.lat.toFixed(4)}°N, {localObserver.lng.toFixed(4)}°E{"\n"}{localObserver.tz}
            </Text>
          )}
        </View>

        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>నోటిఫికేషన్లు</Text>
            <Text style={s.sectionSubtitle}>Notifications</Text>
          </View>
          <GoldDivider />

          <SettingRow>
            <View style={{ flex: 1 }}>
              <Text style={s.settingLabel}>Daily Panchangam</Text>
              <Text style={s.settingHint}>Arrives at sunrise</Text>
            </View>
            <Switch
              value={notifPrefs.dailyEnabled}
              onValueChange={(val) => {
                Haptics.selectionAsync();
                updateNotifPrefs({ ...notifPrefs, dailyEnabled: val });
              }}
              trackColor={{ false: Colors.grayLight, true: Colors.goldLight }}
              thumbColor={notifPrefs.dailyEnabled ? Colors.gold : Colors.white}
              ios_backgroundColor={Colors.grayLight}
            />
          </SettingRow>

          <SettingRow>
            <View style={{ flex: 1 }}>
              <Text style={s.settingLabel}>Festival Reminders</Text>
              <Text style={s.settingHint}>24 hours before each festival</Text>
            </View>
            <Switch
              value={notifPrefs.festivalsEnabled}
              onValueChange={(val) => {
                Haptics.selectionAsync();
                updateNotifPrefs({ ...notifPrefs, festivalsEnabled: val });
              }}
              trackColor={{ false: Colors.grayLight, true: Colors.goldLight }}
              thumbColor={notifPrefs.festivalsEnabled ? Colors.gold : Colors.white}
              ios_backgroundColor={Colors.grayLight}
            />
          </SettingRow>
        </View>

        <View style={[s.card, s.cardShadow]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>ప్రో ఫీచర్లు</Text>
            <Text style={s.sectionSubtitle}>Pro Features</Text>
          </View>
          <GoldDivider />

          {[
            {
              icon: <MaterialCommunityIcons name="earth" size={20} color={isPro ? Colors.success : Colors.gray} />,
              label: "Dual Timezone Sync",
              desc: "Compare Local vs India timings"
            },
            {
              icon: <MaterialCommunityIcons name="advertisements-off" size={20} color={isPro ? Colors.success : Colors.gray} />,
              label: "Ad-Free Experience",
              desc: "Remove all advertisements"
            },
            {
              icon: <MaterialCommunityIcons name="widgets-outline" size={20} color={isPro ? Colors.success : Colors.gray} />,
              label: "Home Screen Widgets",
              desc: "Glanceable daily Panchangam"
            },
          ].map((feat, i) => (
            <View key={i} style={[s.settingRow, { alignItems: "flex-start", paddingVertical: 12 }]}>
              <View style={s.featureIconWrap}>{feat.icon}</View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.settingLabel}>{feat.label}</Text>
                <Text style={s.settingHint}>{feat.desc}</Text>
              </View>
              <Ionicons
                name={isPro ? "checkmark-circle" : "lock-closed"}
                size={18}
                color={isPro ? Colors.success : Colors.gray}
              />
            </View>
          ))}
        </View>

        <View style={[s.card, s.cardShadow, s.aboutCard]}>
          <View style={s.aboutLogo}>
            <MaterialCommunityIcons name="weather-sunset-up" size={32} color={Colors.gold} />
          </View>
          <Text style={s.aboutTitle}>తెలుగు దర్శిని</Text>
          <Text style={s.aboutVersion}>Version 1.0.0</Text>
          <Text style={s.aboutEngine}>Panchangam Engine: Surya Siddhanta + SunCalc</Text>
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

  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.goldPale,
  },
  settingLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingLabel: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.black,
  },
  settingValue: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    maxWidth: 180,
    textAlign: "right",
  },
  settingHint: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 2,
  },
  settingCoords: {
    fontSize: 11,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }) as string,
    color: Colors.gray,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 16,
  },

  badge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeFree: { backgroundColor: Colors.grayLight },
  badgePro: { backgroundColor: Colors.gold },
  badgeText: {
    fontSize: 12,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroonDark,
    letterSpacing: 1,
  },

  upgradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.maroon,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: Colors.gold,
  },
  upgradeBtnText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: Colors.gold,
  },
  upgradeBtnSub: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.goldLight,
    marginTop: 1,
  },

  proActiveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    padding: 10,
    backgroundColor: "#F0FFF4",
    borderRadius: 10,
  },
  proActiveText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.success,
    flex: 1,
  },

  featureIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.grayLight,
    justifyContent: "center",
    alignItems: "center",
  },

  aboutCard: {
    alignItems: "center",
    paddingVertical: 24,
  },
  aboutLogo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: Colors.maroon,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.gold,
  },
  aboutTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: Colors.maroon,
  },
  aboutVersion: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 4,
  },
  aboutEngine: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.gray,
    marginTop: 4,
    textAlign: "center",
  },
});
