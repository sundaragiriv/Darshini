/**
 * ============================================================================
 *  NotificationManager.js — Telugu Dharsini
 *  Local Push Notification Scheduling Engine
 * ============================================================================
 *
 *  Responsibilities:
 *    1. Request and manage notification permissions.
 *    2. Schedule a Daily Panchangam summary at local sunrise.
 *    3. Schedule Festival Reminder notifications 24 hours in advance.
 *    4. Cancel / reschedule when location or preferences change.
 *
 *  Architecture:
 *    - Uses `expo-notifications` (local only — no push server).
 *    - Persists schedule metadata to AsyncStorage so it survives restarts.
 *    - Sunrise time is recalculated daily via PanchangEngine.
 * ============================================================================
 */

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import AsyncStorage from "@react-native-async-storage/async-storage";
import moment from "moment-timezone";
import { getSunTimes, getUpcomingFestivals, computePanchangam, HYDERABAD } from "./PanchangEngine";

// ── Storage Keys ────────────────────────────────────────────────────────────
const STORAGE_KEY_DAILY = "@dharsini/daily_notification_ids";
const STORAGE_KEY_FEST = "@dharsini/festival_notification_ids";
const STORAGE_KEY_PREFS = "@dharsini/notification_prefs";

// ── Notification Channels (Android) ─────────────────────────────────────────
const CHANNEL_DAILY = "daily-panchangam";
const CHANNEL_FESTIVAL = "festival-reminders";

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 1 — CONFIGURATION & PERMISSIONS                                ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Configure the notification handler — determines how notifications appear
 * when the app is in the foreground.
 */
export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Request notification permissions from the user.
 * Must be called before any scheduling.
 *
 * @returns {boolean} Whether permission was granted.
 */
export async function requestPermissions() {
  // Physical device check — simulators may behave differently.
  if (!Device.isDevice) {
    console.log("[Notifications] Running on simulator — skipping permission request.");
    return false;
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("[Notifications] Permission not granted.");
    return false;
  }

  // Set up Android notification channels
  if (Device.osName === "Android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_DAILY, {
      name: "Daily Panchangam",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#D4AF37",
      sound: "default",
    });

    await Notifications.setNotificationChannelAsync(CHANNEL_FESTIVAL, {
      name: "Festival Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: "#800000",
      sound: "default",
    });
  }

  return true;
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 2 — DAILY PANCHANGAM NOTIFICATION                              ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Build the notification body for a daily Panchangam summary.
 *
 * @param {Date}   date
 * @param {Object} observer - { lat, lng, tz }
 * @returns {string}
 */
function buildDailySummary(date, observer) {
  const p = computePanchangam(date, observer.lat, observer.lng, observer.tz);

  return (
    `🌅 ${p.vara.name}\n` +
    `తిథి: ${p.tithi.name} (${p.tithi.paksha})\n` +
    `నక్షత్రం: ${p.nakshatra.name}\n` +
    `యోగం: ${p.yoga.name}\n` +
    `కరణం: ${p.karana.name}\n` +
    `సూర్యోదయం: ${p.sunrise} | సూర్యాస్తమయం: ${p.sunset}`
  );
}

/**
 * Schedule the daily Panchangam notification at tomorrow's sunrise.
 *
 * Strategy:
 *   - We schedule ONE notification for the next sunrise.
 *   - When the notification fires (or app opens), we reschedule the next one.
 *   - This avoids drift from static `repeatInterval` and lets us track
 *     changing sunrise times across seasons.
 *
 * @param {Object} observer - { lat, lng, tz }
 * @param {number} [daysAhead=1] - How many days ahead to schedule.
 */
export async function scheduleDailySunrise(observer, daysAhead = 1) {
  try {
    // Cancel any existing daily notification
    await cancelDailyNotification();

    const targetDate = moment().tz(observer.tz).add(daysAhead, "days").toDate();
    const sun = getSunTimes(targetDate, observer.lat, observer.lng, observer.tz);

    // Don't schedule if sunrise is in the past (edge case: late‑night scheduling)
    const triggerDate = sun.sunrise.toDate();
    if (triggerDate <= new Date()) {
      // Schedule for the day after instead
      return scheduleDailySunrise(observer, daysAhead + 1);
    }

    const summary = buildDailySummary(targetDate, observer);

    const notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "🙏 తెలుగు దర్శిని — నేటి పంచాంగం",
        body: summary,
        data: { type: "daily", date: moment(targetDate).format("YYYY-MM-DD") },
        ...(Device.osName === "Android" && { channelId: CHANNEL_DAILY }),
      },
      trigger: {
        type: "date",
        date: triggerDate,
      },
    });

    // Persist the ID so we can cancel later
    await AsyncStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify([notifId]));
    console.log(`[Notifications] Daily scheduled for ${sun.sunrise.format("YYYY-MM-DD hh:mm A")}`);

    return notifId;
  } catch (error) {
    console.error("[Notifications] Failed to schedule daily:", error);
    return null;
  }
}

/**
 * Cancel the currently‑scheduled daily notification.
 */
export async function cancelDailyNotification() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_DAILY);
    if (raw) {
      const ids = JSON.parse(raw);
      for (const id of ids) {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
      await AsyncStorage.removeItem(STORAGE_KEY_DAILY);
    }
  } catch (e) {
    console.warn("[Notifications] Error cancelling daily:", e);
  }
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 3 — FESTIVAL REMINDERS                                         ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Schedule reminder notifications for upcoming festivals.
 * Each reminder fires 24 hours before the festival date at 8:00 AM local.
 *
 * @param {string} tz - IANA timezone for the user.
 * @param {number} [count=10] - Number of upcoming festivals to schedule.
 */
export async function scheduleFestivalReminders(tz, count = 10) {
  try {
    // Clear previous festival notifications
    await cancelFestivalReminders();

    const festivals = getUpcomingFestivals(count);
    const scheduledIds = [];

    for (const fest of festivals) {
      // Trigger = festival date minus 24h, at 8 AM local
      const triggerMom = moment.tz(fest.date, tz).subtract(1, "day").hour(8).minute(0).second(0);

      // Skip if the trigger time is already past
      if (triggerMom.isBefore(moment())) continue;

      const notifId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🎉 రేపు పండగ — ${fest.name}`,
          body: `${fest.nameEn}\nరేపటి తేదీ: ${moment(fest.date).format("DD MMM YYYY")}`,
          data: { type: "festival", date: fest.date, name: fest.nameEn },
          ...(Device.osName === "Android" && { channelId: CHANNEL_FESTIVAL }),
        },
        trigger: {
          type: "date",
          date: triggerMom.toDate(),
        },
      });

      scheduledIds.push(notifId);
    }

    await AsyncStorage.setItem(STORAGE_KEY_FEST, JSON.stringify(scheduledIds));
    console.log(`[Notifications] Scheduled ${scheduledIds.length} festival reminders.`);

    return scheduledIds;
  } catch (error) {
    console.error("[Notifications] Failed to schedule festivals:", error);
    return [];
  }
}

/**
 * Cancel all scheduled festival reminders.
 */
export async function cancelFestivalReminders() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_FEST);
    if (raw) {
      const ids = JSON.parse(raw);
      for (const id of ids) {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
      await AsyncStorage.removeItem(STORAGE_KEY_FEST);
    }
  } catch (e) {
    console.warn("[Notifications] Error cancelling festivals:", e);
  }
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 4 — PREFERENCE MANAGEMENT                                      ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Notification preference structure:
 * {
 *   dailyEnabled: boolean,
 *   festivalsEnabled: boolean,
 *   observer: { lat, lng, tz },
 * }
 */

/**
 * Save notification preferences and reschedule accordingly.
 *
 * @param {Object} prefs - Notification preferences object.
 */
export async function savePreferencesAndReschedule(prefs) {
  await AsyncStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(prefs));

  if (prefs.dailyEnabled && prefs.observer) {
    await scheduleDailySunrise(prefs.observer);
  } else {
    await cancelDailyNotification();
  }

  if (prefs.festivalsEnabled && prefs.observer) {
    await scheduleFestivalReminders(prefs.observer.tz);
  } else {
    await cancelFestivalReminders();
  }
}

/**
 * Load saved notification preferences.
 *
 * @returns {Object|null}
 */
export async function loadPreferences() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_PREFS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  SECTION 5 — BOOTSTRAP                                                  ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

/**
 * Full initialization — call once at app startup.
 *
 * 1. Configure the handler.
 * 2. Request permissions.
 * 3. Load saved prefs and reschedule.
 *
 * @param {Object} [defaultObserver] - Fallback observer if no prefs saved.
 * @returns {boolean} Whether notifications are active.
 */
export async function initializeNotifications(defaultObserver = HYDERABAD) {
  configureNotifications();

  const granted = await requestPermissions();
  if (!granted) return false;

  const prefs = await loadPreferences();

  if (prefs) {
    await savePreferencesAndReschedule(prefs);
  } else {
    // First launch — schedule with defaults
    await savePreferencesAndReschedule({
      dailyEnabled: true,
      festivalsEnabled: true,
      observer: defaultObserver,
    });
  }

  // Listen for received notifications to chain the next daily
  Notifications.addNotificationReceivedListener(async (notification) => {
    const data = notification.request.content.data;
    if (data?.type === "daily") {
      // Reschedule the next daily at tomorrow's sunrise
      const obs = prefs?.observer ?? defaultObserver;
      await scheduleDailySunrise(obs);
    }
  });

  return true;
}
