# Telugu Dharsini — Telugu Panchangam App

A production-grade Telugu Panchangam mobile app built with Expo Router.

## Architecture

### Frontend (Expo Router / React Native)
- **app/(tabs)/index.tsx** — Home screen: Dual observer Panchangam card, inauspicious periods, upcoming festivals
- **app/(tabs)/calendar.tsx** — Calendar screen: Month grid, day-level Panchangam, festival list
- **app/(tabs)/settings.tsx** — Settings: Account/Pro upgrade, location info, notification toggles

### Engine (Root + lib/ mirror)
- **PanchangEngine.js** (root) + **lib/PanchangEngine.js** — Core Vedic astronomical computation module
  - Surya Siddhanta + SunCalc sun/moon longitude calculations
  - Tithi, Nakshatra, Yoga, Karana, Vara computation (Udaya Tithi convention)
  - Rahu Kaalam, Yamagandam, Gulika Kaalam (8-part day division)
  - Varjyam calculation from Nakshatra ghati offsets
  - Dual-observer API (local vs. home/India comparison)
  - Festival calendar 2026
  
- **NotificationManager.js** (root) + **lib/NotificationManager.js** — Native notification scheduling
- **NotificationManager.web.js** (root) + **lib/NotificationManager.web.js** — Web stub
- **PanchangCalendar.js** (root) — Wall-calendar component using `react-native-calendars`
  - Dense Agraharam-style layout: date + Tithi (6 chars) + Nakshatra (5 chars) per cell
  - Shukla paksha cells in light blue, Krishna paksha in cream
  - Accepts `observer` prop (lat/lng/tz) for location-aware calculations

### State Management
- **context/UserContext.tsx** — Global state: isPro, localObserver, homeObserver, notifPrefs
  - GPS location detection with reverse geocoding
  - AsyncStorage persistence
  - Notification initialization

## Design System
- **Colors**: Deep Maroon `#800000` · Gold `#D4AF37/#FFD700` · Cream `#FFF8E7` / parchment `rgba(255,251,230,0.97)`
- **Typography**:
  - `Ramabhadra_400Regular` — Display/headers (34pt, gold glow textShadow for title)
  - `HindGuntur` 400/600/700 — Body Telugu text
  - `Poppins` 400/600/700/800 — UI labels and badges
- **GoldCard**: LinearGradient border (`#B8860B→#FFD700→#D4AF37`) wrapping all content cards
- **Header**: LinearGradient (`#800000 → #5A0000 → #800000`) with animated shimmer overlay (3-second looping pulse)
- **Tab Navigation**: NativeTabs (iOS 26+ liquid glass) + ClassicTabs fallback with maroon/gold theme

## Features
- Full 5-limb Panchangam (Tithi, Nakshatra, Yoga, Karana, Vara) at sunrise (Udaya Tithi)
- Dual-observer mode: Local GPS vs. Home (Hyderabad, India) — Pro feature
- **Auspicious times** (ShubhCard): Brahma Muhurtham (sunrise − 96 min), Abhijit Muhurtham (midday slot 7/15), Amrit Kaal
- Inauspicious periods: Rahu Kaalam, Yamagandam, Gulika Kaalam, Varjyam
- Monthly calendar with two views: interactive Grid + dense Agraharam wall-calendar (toggle in header)
  - Grid: touchable day cells with festival dots, tap to see full day Panchangam below
  - Wall (Agraharam): react-native-calendars with Tithi/time/Nakshatra per cell, Shukla/Krishna color coding
- Festival calendar with countdown (2026 Telugu festivals)
- Notification scheduling: daily at sunrise + festival reminders 24h prior
- Freemium: Free = local only; Pro = dual timezone sync + ad-free

## Running
- Backend: `npm run server:dev` (port 5000)
- Frontend: `npm run expo:dev` (port 8081)

## Dependencies Added
- `suncalc` — High-precision sunrise/sunset calculations
- `moment-timezone` — Cross-timezone date arithmetic
- `expo-notifications@~0.32.16` — Local push notifications (native only)
- `expo-device@~8.0.10` — Device detection for notification permissions
- `@expo-google-fonts/poppins` — Typography
- `react-native-calendars` — Wall-calendar (Agraharam) view with custom dayComponent
- `expo-av@16.0.8` — Video playback for looping background video

## Video Background
- `components/BackgroundVideo.native.tsx` — expo-av Video component, absoluteFill, looping, `isMuted` prop
- `components/BackgroundVideo.web.tsx` — No-op (returns null; expo-av Audio/Recording doesn't support web)
- `assets/bg_motion.mp4` — **Replace this placeholder** (9KB black video) with your real cinematic background video
- A semi-transparent dark overlay (`rgba(0,0,0,0.52)`) ensures all text remains readable over any video
- Mute toggle button (speaker icon) in the header lets users unmute the ambient audio; defaults to muted
