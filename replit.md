# Telugu Dharsini — Telugu Panchangam App

A production-grade Telugu Panchangam mobile app built with Expo Router.

## Architecture

### Frontend (Expo Router / React Native)
- **app/(tabs)/index.tsx** — Home screen: Dual observer Panchangam card, inauspicious periods, upcoming festivals
- **app/(tabs)/calendar.tsx** — Calendar screen: Month grid, day-level Panchangam, festival list
- **app/(tabs)/settings.tsx** — Settings: Account/Pro upgrade, location info, notification toggles

### Engine
- **lib/PanchangEngine.js** — Core Vedic astronomical computation module
  - Surya Siddhanta + SunCalc sun/moon longitude calculations
  - Tithi, Nakshatra, Yoga, Karana, Vara computation (Udaya Tithi convention)
  - Rahu Kaalam, Yamagandam, Gulika Kaalam (8-part day division)
  - Varjyam calculation from Nakshatra ghati offsets
  - Dual-observer API (local vs. home/India comparison)
  - Festival calendar 2026
  
- **lib/NotificationManager.js** — Native notification scheduling
- **lib/NotificationManager.web.js** — Web stub (notifications not supported on web)

### State Management
- **context/UserContext.tsx** — Global state: isPro, localObserver, homeObserver, notifPrefs
  - GPS location detection with reverse geocoding
  - AsyncStorage persistence
  - Notification initialization

## Design System
- **Colors**: Deep Maroon `#800000` · Gold `#D4AF37` · Cream `#FFF8E7`
- **Typography**: Poppins (400/600/700/800) from @expo-google-fonts/poppins
- **Tab Navigation**: NativeTabs (iOS 26+ liquid glass) + ClassicTabs fallback with maroon/gold theme

## Features
- Full 5-limb Panchangam (Tithi, Nakshatra, Yoga, Karana, Vara) at sunrise (Udaya Tithi)
- Dual-observer mode: Local GPS vs. Home (Hyderabad, India) — Pro feature
- Inauspicious periods: Rahu Kaalam, Yamagandam, Gulika Kaalam, Varjyam
- Monthly calendar with festival dots, day selection, Panchangam lookup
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
