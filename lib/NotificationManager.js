import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import AsyncStorage from "@react-native-async-storage/async-storage";
import moment from "moment-timezone";
import { getSunTimes, getUpcomingFestivals, computePanchangam, HYDERABAD } from "./PanchangEngine";

const STORAGE_KEY_DAILY = "@dharsini/daily_notification_ids";
const STORAGE_KEY_FEST = "@dharsini/festival_notification_ids";
const STORAGE_KEY_PREFS = "@dharsini/notification_prefs";

const CHANNEL_DAILY = "daily-panchangam";
const CHANNEL_FESTIVAL = "festival-reminders";
let dailyNotificationSubscription = null;
let lastDailyRescheduleAt = 0;

export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestPermissions() {
  if (!Device.isDevice) {
    return false;
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return false;
  }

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

function buildDailySummary(date, observer) {
  const p = computePanchangam(date, observer.lat, observer.lng, observer.tz);
  return (
    `${p.vara.name}\n` +
    `తిథి: ${p.tithi.name} (${p.tithi.paksha})\n` +
    `నక్షత్రం: ${p.nakshatra.name}\n` +
    `యోగం: ${p.yoga.name}\n` +
    `సూర్యోదయం: ${p.sunrise} | సూర్యాస్తమయం: ${p.sunset}`
  );
}

export async function scheduleDailySunrise(observer, daysAhead = 1) {
  try {
    await cancelDailyNotification();

    const targetDate = moment().tz(observer.tz).add(daysAhead, "days").toDate();
    const sun = getSunTimes(targetDate, observer.lat, observer.lng, observer.tz);
    const triggerDate = sun.sunrise.toDate();

    if (triggerDate <= new Date()) {
      return scheduleDailySunrise(observer, daysAhead + 1);
    }

    const summary = buildDailySummary(targetDate, observer);

    const notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "తెలుగు దర్శిని — నేటి పంచాంగం",
        body: summary,
        data: { type: "daily", date: moment(targetDate).format("YYYY-MM-DD") },
        ...(Device.osName === "Android" && { channelId: CHANNEL_DAILY }),
      },
      trigger: { type: "date", date: triggerDate },
    });

    await AsyncStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify([notifId]));
    return notifId;
  } catch (error) {
    console.error("[Notifications] Failed to schedule daily:", error);
    return null;
  }
}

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
  } catch (e) {}
}

export async function scheduleFestivalReminders(tz, count = 10) {
  try {
    await cancelFestivalReminders();
    const festivals = getUpcomingFestivals(count);
    const scheduledIds = [];

    for (const fest of festivals) {
      const triggerMom = moment.tz(fest.date, tz).subtract(1, "day").hour(8).minute(0).second(0);
      if (triggerMom.isBefore(moment())) continue;

      const notifId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `రేపు పండగ — ${fest.name}`,
          body: `${fest.nameEn}\nరేపటి తేదీ: ${moment(fest.date).format("DD MMM YYYY")}`,
          data: { type: "festival", date: fest.date, name: fest.nameEn },
          ...(Device.osName === "Android" && { channelId: CHANNEL_FESTIVAL }),
        },
        trigger: { type: "date", date: triggerMom.toDate() },
      });
      scheduledIds.push(notifId);
    }

    await AsyncStorage.setItem(STORAGE_KEY_FEST, JSON.stringify(scheduledIds));
    return scheduledIds;
  } catch (error) {
    return [];
  }
}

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
  } catch (e) {}
}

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

export async function loadPreferences() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_PREFS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function initializeNotifications(defaultObserver = HYDERABAD) {
  configureNotifications();

  const granted = await requestPermissions();
  if (!granted) return false;

  const prefs = await loadPreferences();

  if (prefs) {
    await savePreferencesAndReschedule(prefs);
  } else {
    await savePreferencesAndReschedule({
      dailyEnabled: true,
      festivalsEnabled: true,
      observer: defaultObserver,
    });
  }

  if (dailyNotificationSubscription) {
    dailyNotificationSubscription.remove();
    dailyNotificationSubscription = null;
  }

  dailyNotificationSubscription = Notifications.addNotificationReceivedListener(async (notification) => {
    const data = notification.request.content.data;
    if (data?.type === "daily") {
      const now = Date.now();
      if (now - lastDailyRescheduleAt < 10000) return;
      lastDailyRescheduleAt = now;
      const obs = prefs?.observer ?? defaultObserver;
      await scheduleDailySunrise(obs);
    }
  });

  return true;
}
