import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import moment from "moment-timezone";
import { HYDERABAD } from "@/lib/PanchangEngine";
import { initializeNotifications, savePreferencesAndReschedule } from "@/lib/NotificationManager";

interface Observer {
  lat: number;
  lng: number;
  tz: string;
  label: string;
}

interface NotifPrefs {
  dailyEnabled: boolean;
  festivalsEnabled: boolean;
}

interface UserContextValue {
  isPro: boolean;
  localObserver: Observer | null;
  homeObserver: Observer;
  loading: boolean;
  notifPrefs: NotifPrefs;
  upgradeToPro: () => void;
  updateHome: (obs: Observer) => void;
  updateNotifPrefs: (prefs: NotifPrefs) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  const [localObserver, setLocalObserver] = useState<Observer | null>(null);
  const [homeObserver, setHomeObserver] = useState<Observer>(HYDERABAD as Observer);
  const [loading, setLoading] = useState(true);
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>({
    dailyEnabled: true,
    festivalsEnabled: true,
  });

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem("@dharsini/user");
        if (stored) {
          const data = JSON.parse(stored);
          if (data.isPro) setIsPro(data.isPro);
          if (data.homeObserver) {
            const obs = data.homeObserver;
            const validTz = obs.tz && moment.tz.zone(obs.tz) ? obs.tz : "Asia/Kolkata";
            setHomeObserver({ ...obs, tz: validTz });
          }
          if (data.notifPrefs) setNotifPrefs(data.notifPrefs);
        }
      } catch (e) {
        console.warn("Failed to load user prefs:", e);
      }
    })();
  }, []);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      setLocalObserver((prev) => prev ?? { ...HYDERABAD as Observer, label: "Default (Hyderabad)" });
      setLoading(false);
    }, 5000);

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setLocalObserver({ ...HYDERABAD as Observer, label: "Location Unavailable" });
          setLoading(false);
          clearTimeout(fallbackTimer);
          return;
        }

        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        let label = "Current Location";
        try {
          const reverse = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          const geo = reverse?.[0];
          if (geo) {
            label = [geo.city, geo.region, geo.country].filter(Boolean).join(", ") || label;
          }
        } catch {
          // Keep fallback label when reverse geocoding is unavailable.
        }

        const guessedTz = moment.tz.guess();
        const tz = (guessedTz && moment.tz.zone(guessedTz)) ? guessedTz : "Asia/Kolkata";
        setLocalObserver({
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          tz,
          label,
        });
      } catch (e) {
        setLocalObserver({ ...HYDERABAD as Observer, label: "Default (Hyderabad)" });
      } finally {
        setLoading(false);
        clearTimeout(fallbackTimer);
      }
    })();

    return () => clearTimeout(fallbackTimer);
  }, []);

  useEffect(() => {
    if (localObserver) {
      initializeNotifications(localObserver).catch(() => {});
    }
  }, [localObserver]);

  const persist = useCallback(async (updates: Partial<{ isPro: boolean; homeObserver: Observer; notifPrefs: NotifPrefs }>) => {
    const current = { isPro, homeObserver, notifPrefs, ...updates };
    await AsyncStorage.setItem("@dharsini/user", JSON.stringify(current));
  }, [isPro, homeObserver, notifPrefs]);

  const upgradeToPro = useCallback(() => {
    setIsPro(true);
    persist({ isPro: true });
  }, [persist]);

  const updateHome = useCallback((obs: Observer) => {
    setHomeObserver(obs);
    persist({ homeObserver: obs });
  }, [persist]);

  const updateNotifPrefs = useCallback(async (prefs: NotifPrefs) => {
    setNotifPrefs(prefs);
    persist({ notifPrefs: prefs });
    if (localObserver) {
      await savePreferencesAndReschedule({ ...prefs, observer: localObserver }).catch(() => {});
    }
  }, [localObserver, persist]);

  const value = useMemo<UserContextValue>(() => ({
    isPro,
    localObserver,
    homeObserver,
    loading,
    notifPrefs,
    upgradeToPro,
    updateHome,
    updateNotifPrefs,
  }), [isPro, localObserver, homeObserver, loading, notifPrefs, upgradeToPro, updateHome, updateNotifPrefs]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextValue {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within UserProvider");
  return context;
}
