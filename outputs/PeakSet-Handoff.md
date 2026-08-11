# PeakSet handoff

PeakSet is a complete Expo/React Native application for iOS, Android, and a browser preview. Its core rule is intentionally narrow: one heaviest weight + reps result per exercise per day, with multiple exercises allowed each day.

![PeakSet Today screen](./peakset-preview.jpg)

## Review map

- Start with `README.md` for setup and product behavior.
- Review `DESIGN.md` and `design-tokens.json` for the visual system.
- Review `src/domain/strength.ts` for PR and Epley estimated-1RM logic.
- Review `src/data/migrations.ts`, `repositories.ts`, and `transactions.ts` for local storage and cross-platform transaction behavior.
- Review `src/app/log.tsx` for the fast workout-entry flow.
- Review `src/app/(tabs)/progress.tsx` and `src/features/progress/` for history and chart behavior.
- Review `src/services/backupService.ts` and `csvService.ts` for user-controlled exports.

## Verification completed

- Strict TypeScript compilation
- Expo ESLint
- 11 Jest suites / 33 tests
- Expo config and local Expo Doctor checks
- Live mobile-viewport browser walkthrough of logging, SQLite persistence, PR calculation, progress, favorites, and kg/lb conversion
- Visual inspection at 390×844

Expo Doctor's two network-backed metadata checks could not complete in this environment because its HTTPS client encountered a self-signed certificate. The other 18 checks passed and no local project/configuration issue was reported.

## Brand asset

The app icon was generated with Codex's built-in image generator and saved in `assets/images/peakset-icon-original.png`, then resized into the configured iOS, Android, splash, and favicon assets.

Final prompt: “Premium futuristic fitness progress-tracking app icon for PeakSet: a bold geometric mark combining a barbell plate with an upward progress line and subtle P silhouette; near-black graphite background, electric chartreuse primary, cyan accent, crisp vector-like geometry, high contrast, no words, no letters, no gradients, no mockup, no border, centered, professional App Store icon.”

## Before distribution

Signing credentials, store listings, developer accounts, and real-device release testing are intentionally outside the source build. Follow `docs/release-checklist.md` before private or store distribution.
