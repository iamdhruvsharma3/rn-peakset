# PeakSet

PeakSet is a private, offline-first top-set tracker for iOS and Android. During a workout, log the heaviest weight and reps completed for each exercise; PeakSet turns those entries into weight PRs, reps-at-weight PRs, estimated-strength PRs, and per-exercise progress views.

![PeakSet Today screen](./outputs/peakset-preview.jpg)

## What is included

- Fast top-set logging with previous values prefilled, direct numeric input, stepper controls, haptics, and **Save & add next**.
- Multiple exercises per day with one strongest set per exercise/day.
- 37 built-in exercises, search, muscle-group filters, favorites, and custom exercises.
- Weight, reps, and estimated 1RM trends with 1M, 3M, 6M, 1Y, and all-time ranges.
- Automatic Weight PR, Rep PR, and Strength PR detection.
- kg/lb conversion and dark, light, or system appearance.
- Local SQLite storage only: no account, analytics, cloud database, or background network connection.
- Restorable JSON backups, CSV export, and an in-app local-data reset.
- Optional AI nutrition estimates: a user-requested text or meal-photo estimate is always editable before local save; manual logging and saved meals work offline.
- Accessible labels, 44pt+ touch targets, dynamic layouts, and non-color PR labels.

## Run it

Requirements: Node.js 22.13 or newer, npm, and either Expo Go, Xcode, or Android Studio.

```bash
npm install
npm start
```

Then press `i` for the iOS Simulator, `a` for an Android emulator, or scan the QR code with Expo Go. You can also run a platform directly:

```bash
npm run ios
npm run android
npm run web
```

## Verify it

```bash
npm run typecheck
npm run lint
npm run test:ci
```

The optional Maestro smoke flows live in `.maestro/` and are intended for an installed development build.

## Data model

`daily_performances` enforces a unique `(exercise_id, performed_on)` pair. Saving an exercise again on the same day updates that day's top set instead of creating a duplicate. All canonical weights are stored in kilograms; pounds are converted only at input and display boundaries.

Estimated 1RM uses the Epley formula:

```text
e1RM = weight × (1 + reps / 30)
```

## Privacy and backup safety

The database is an on-device `expo-sqlite` file. PeakSet makes no application-level network requests. The only way workout data leaves the app is when the user explicitly chooses JSON backup or CSV export through the operating-system share sheet.

When configured, AI Nutrition is the exception: PeakSet sends only a meal description or an explicitly chosen, downscaled meal photo to the configured nutrition service after the person requests an estimate. It never sends workout history and never logs an estimate until it is reviewed and saved. See [AI Nutrition v1](./docs/ai-nutrition.md) for the required backend contract and privacy constraints.

Restore validates the backup format before replacing data and performs the replacement in a transaction. Keep a recent JSON backup before resetting the app or removing it from a device.

## Architecture

- `src/app` — Expo Router screens and navigation
- `src/data` — SQLite migrations, repositories, transaction compatibility, and app data context
- `src/domain` — types, validation, unit conversion, and PR/e1RM calculations
- `src/features` — logging, progress chart, and Today view models
- `src/components/ui` — reusable accessible design-system primitives
- `src/services` — JSON backup/restore and CSV export
- `src/theme` — color, typography, spacing, radius, and motion tokens

Design decisions are documented in `DESIGN.md` and `docs/plans/`. Release checks are in `docs/release-checklist.md`.

## Production builds

The app identifiers are already configured in `app.json` as `com.peakset.personal`. For store or private distribution builds, install and configure EAS CLI, then create the desired iOS/Android profiles in `eas.json`. Signing credentials and store accounts are intentionally not created by this repository.
