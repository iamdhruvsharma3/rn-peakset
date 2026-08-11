# PeakSet Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a polished offline-first Expo application for iOS and Android that records one top set per exercise per day and visualizes progressive overload.

**Architecture:** Expo Router owns navigation, while feature modules own screen composition. SQLite repositories provide durable local data behind typed domain services; calculations and presentation transforms remain pure and thoroughly unit-tested. A token-based UI system produces a dark-first futuristic visual language without coupling screens to persistence.

**Tech Stack:** Expo SDK 57, React Native, TypeScript, Expo Router, expo-sqlite, react-native-gifted-charts, react-native-svg, Reanimated, Expo Haptics, Expo FileSystem/Sharing/DocumentPicker, Zod, Jest, React Native Testing Library.

---

### Task 1: Scaffold and quality baseline

**Files:**
- Create: `package.json`
- Create: `app.json`
- Create: `tsconfig.json`
- Create: `eslint.config.js`
- Create: `jest.config.js`
- Create: `jest.setup.ts`
- Create: `src/app/_layout.tsx`
- Create: `src/app/(tabs)/_layout.tsx`
- Create: `src/app/(tabs)/index.tsx`
- Create: `src/app/(tabs)/progress.tsx`
- Create: `src/app/(tabs)/exercises.tsx`
- Create: `src/app/(tabs)/settings.tsx`
- Test: `src/__tests__/smoke.test.tsx`

**Steps:**
1. Generate an Expo Router TypeScript application using the current SDK 57 default template and copy the generated baseline into the repository without replacing `docs/` or `.git/`.
2. Install the local database, chart, validation, file, font, haptic, test, and lint dependencies with `npx expo install` where Expo controls compatible versions.
3. Add Jest Expo, React Native Testing Library, strict TypeScript, ESLint, and scripts for `test`, `test:watch`, `typecheck`, and `lint`.
4. Write a smoke test that renders the root Today route and expects the product name.
5. Run `npm test -- --runInBand`; expect the smoke test to fail before the real shell exists.
6. Add the route shell and placeholder tab routes, then rerun the test and expect PASS.
7. Run `npm run typecheck` and `npm run lint`; expect both to pass.
8. Commit with `chore: scaffold PeakSet Expo application`.

### Task 2: Design system and reusable primitives

**Files:**
- Create: `src/theme/tokens.ts`
- Create: `src/theme/ThemeProvider.tsx`
- Create: `src/components/ui/AppText.tsx`
- Create: `src/components/ui/Screen.tsx`
- Create: `src/components/ui/GlassCard.tsx`
- Create: `src/components/ui/GradientButton.tsx`
- Create: `src/components/ui/IconButton.tsx`
- Create: `src/components/ui/MetricPill.tsx`
- Create: `src/components/ui/EmptyState.tsx`
- Create: `src/components/ui/SegmentedControl.tsx`
- Test: `src/components/ui/__tests__/GradientButton.test.tsx`

**Steps:**
1. Write a failing component test asserting that GradientButton exposes its label, button role, disabled state, and minimum touch target.
2. Run the focused test and confirm failure.
3. Define semantic color, typography, spacing, radius, shadow, and motion tokens for dark and light themes.
4. Implement the theme provider and accessible primitives, including reduced-motion awareness and visible pressed/disabled states.
5. Load bundled Space Grotesk fonts in the root layout and keep native fallbacks.
6. Rerun component tests, type checking, and linting; expect all to pass.
7. Commit with `feat: add PeakSet visual design system`.

### Task 3: Pure workout domain logic

**Files:**
- Create: `src/domain/models.ts`
- Create: `src/domain/units.ts`
- Create: `src/domain/strength.ts`
- Create: `src/domain/validation.ts`
- Create: `src/domain/dates.ts`
- Test: `src/domain/__tests__/units.test.ts`
- Test: `src/domain/__tests__/strength.test.ts`
- Test: `src/domain/__tests__/validation.test.ts`

**Steps:**
1. Write failing tests for kg/lb round trips, display rounding, Epley estimates, record detection, prior-result comparison, local date keys, and invalid input rejection.
2. Run `npm test -- src/domain --runInBand`; confirm failures identify the missing modules.
3. Implement branded identifiers and typed Exercise, DailyPerformance, PersonalRecords, and ProgressPoint models.
4. Implement normalization into kilograms and consistent display conversion.
5. Implement Epley calculation, weight/rep/estimated-strength PR detection, and comparison summaries.
6. Implement Zod schemas for performance input and imported backup documents.
7. Rerun domain tests and quality checks; expect all to pass.
8. Commit with `feat: add workout progress domain logic`.

### Task 4: SQLite persistence and starter exercise catalogue

**Files:**
- Create: `src/data/database.ts`
- Create: `src/data/migrations.ts`
- Create: `src/data/seedExercises.ts`
- Create: `src/data/exerciseRepository.ts`
- Create: `src/data/performanceRepository.ts`
- Create: `src/data/preferenceRepository.ts`
- Create: `src/data/types.ts`
- Test: `src/data/__tests__/repositories.test.ts`

**Steps:**
1. Write failing repository tests for migration, starter seeding, search, favorites, custom exercises, same-day upsert, ordered history, edit, delete, and preference persistence.
2. Run the focused suite and confirm failure.
3. Create versioned migrations with foreign keys, indexes, constraints, and a unique `(exercise_id, performed_on)` rule.
4. Seed a concise catalogue of common exercises with stable identifiers and muscle groups.
5. Implement prepared, parameterized repository queries and transactional upserts.
6. Implement a database provider that migrates and seeds before rendering application routes.
7. Rerun repository and full test suites; expect all to pass.
8. Commit with `feat: add offline SQLite workout storage`.

### Task 5: Reactive application data layer

**Files:**
- Create: `src/data/AppDataProvider.tsx`
- Create: `src/data/useExercises.ts`
- Create: `src/data/useTodayPerformances.ts`
- Create: `src/data/useExerciseProgress.ts`
- Create: `src/data/usePreferences.ts`
- Create: `src/data/useDatabaseMutation.ts`
- Test: `src/data/__tests__/AppDataProvider.test.tsx`

**Steps:**
1. Write a failing test proving a successful upsert refreshes Today and progress consumers and exposes a recoverable error on failure.
2. Implement a small subscription/revision provider over the repositories; avoid a server-oriented query framework.
3. Add typed hooks with loading, empty, success, and error states.
4. Wire preferences and theme selection into the root providers.
5. Rerun the focused and full suites; expect PASS.
6. Commit with `feat: add reactive local workout data hooks`.

### Task 6: Fast top-set entry experience

**Files:**
- Create: `src/app/log.tsx`
- Create: `src/features/logging/ExercisePicker.tsx`
- Create: `src/features/logging/TopSetEditor.tsx`
- Create: `src/features/logging/NumberStepper.tsx`
- Create: `src/features/logging/PreviousResult.tsx`
- Create: `src/features/logging/SaveCelebration.tsx`
- Test: `src/features/logging/__tests__/TopSetEditor.test.tsx`
- Test: `src/features/logging/__tests__/logging-flow.test.tsx`

**Steps:**
1. Write failing tests for recent/favorite ordering, exercise search, previous-value prefill, stepper controls, direct numeric input, validation, same-day update, Save, and Save & Add Next.
2. Run the focused tests and confirm failure.
3. Build the full-screen modal picker and editor with autofocus, keyboard-safe layout, large touch targets, and accessible input labels.
4. Add contextual comparison copy, PR preview, deliberate haptic feedback, and reduced-motion-safe celebration.
5. Ensure back navigation never silently discards changed input.
6. Rerun tests and quality checks; expect PASS.
7. Commit with `feat: add rapid top-set logging flow`.

### Task 7: Today dashboard

**Files:**
- Modify: `src/app/(tabs)/index.tsx`
- Create: `src/features/today/TodayHeader.tsx`
- Create: `src/features/today/DailySummaryCard.tsx`
- Create: `src/features/today/PerformanceCard.tsx`
- Create: `src/features/today/TodayEmptyState.tsx`
- Test: `src/features/today/__tests__/TodayScreen.test.tsx`

**Steps:**
1. Write failing tests for the empty state, multiple entries, prior-result change, PR badges, edit navigation, delete confirmation, and delete undo.
2. Implement the Today screen with a compact date header, luminous summary card, performance list, and persistent primary add action.
3. Add optimistic-looking but transaction-confirmed deletion and an undo snackbar.
4. Verify usable layout on narrow screens and with large font scaling.
5. Rerun tests and quality checks; expect PASS.
6. Commit with `feat: build Today workout dashboard`.

### Task 8: Progress analytics and charts

**Files:**
- Modify: `src/app/(tabs)/progress.tsx`
- Create: `src/features/progress/ProgressHeader.tsx`
- Create: `src/features/progress/ExerciseSelector.tsx`
- Create: `src/features/progress/ProgressChart.tsx`
- Create: `src/features/progress/PersonalRecordGrid.tsx`
- Create: `src/features/progress/HistoryList.tsx`
- Create: `src/features/progress/chartData.ts`
- Test: `src/features/progress/__tests__/chartData.test.ts`
- Test: `src/features/progress/__tests__/ProgressScreen.test.tsx`

**Steps:**
1. Write failing tests for chronological transformation, metric switching, unit display, time filtering, sparse histories, personal records, and empty state.
2. Implement chart transformations independently of the chart library.
3. Build the animated gradient area/line chart with accessible textual summaries and touch tooltips.
4. Add Weight, Reps, and Est. 1RM controls plus 1M, 3M, 6M, 1Y, and All filters.
5. Add record cards and a recent-history list beneath the chart.
6. Rerun tests and quality checks; expect PASS.
7. Commit with `feat: visualize progressive overload`.

### Task 9: Exercise library management

**Files:**
- Modify: `src/app/(tabs)/exercises.tsx`
- Create: `src/app/exercise/[id].tsx`
- Create: `src/app/exercise/new.tsx`
- Create: `src/features/exercises/ExerciseListItem.tsx`
- Create: `src/features/exercises/MuscleFilter.tsx`
- Create: `src/features/exercises/ExerciseForm.tsx`
- Test: `src/features/exercises/__tests__/ExercisesScreen.test.tsx`

**Steps:**
1. Write failing tests for search, filtering, favorites, custom creation, duplicate-name validation, archive, and protected starter exercise behavior.
2. Implement the searchable catalogue and muscle-group filter chips.
3. Implement custom-exercise creation and detail/history routes.
4. Use archive instead of destructive deletion when performance history exists.
5. Rerun tests and quality checks; expect PASS.
6. Commit with `feat: add exercise library management`.

### Task 10: Settings, backup, restore, and CSV export

**Files:**
- Modify: `src/app/(tabs)/settings.tsx`
- Create: `src/services/backupService.ts`
- Create: `src/services/csvService.ts`
- Create: `src/features/settings/SettingRow.tsx`
- Create: `src/features/settings/DataManagementCard.tsx`
- Test: `src/services/__tests__/backupService.test.ts`
- Test: `src/services/__tests__/csvService.test.ts`

**Steps:**
1. Write failing tests for versioned backup creation, schema validation, round-trip restore, rollback on invalid data, CSV escaping, and unit-independent exports.
2. Implement JSON backup and transactional restore with Expo FileSystem, DocumentPicker, and Sharing.
3. Implement CSV history export with stable ISO dates and normalized/display values.
4. Build unit, theme, data management, and reset settings with clear confirmations.
5. Rerun tests and quality checks; expect PASS.
6. Commit with `feat: add local backup and preferences`.

### Task 11: Brand assets, polish, and accessibility

**Files:**
- Create: `assets/images/icon.png`
- Create: `assets/images/adaptive-icon.png`
- Create: `assets/images/splash-icon.png`
- Modify: `app.json`
- Modify: `src/app/_layout.tsx`
- Test: `src/__tests__/accessibility.test.tsx`

**Steps:**
1. Create a cohesive PeakSet icon and splash mark matching the violet/cyan visual system.
2. Configure iOS, Android adaptive, and splash assets.
3. Add accessible names, hints, roles, selected states, and non-color PR indicators across the complete application.
4. Add error boundaries, database initialization UI, and polished empty/error states.
5. Test dark/light modes, reduced motion, large fonts, small screens, and keyboard behavior.
6. Rerun tests, type checking, linting, and Expo Doctor; expect all to pass.
7. Commit with `feat: polish PeakSet brand and accessibility`.

### Task 12: Release verification and handoff

**Files:**
- Create: `README.md`
- Create: `.maestro/log-workout.yaml`
- Create: `.maestro/view-progress.yaml`
- Create: `docs/release-checklist.md`

**Steps:**
1. Document prerequisites, install, development, testing, iOS/Android launch, local-data behavior, and backup safety.
2. Add Maestro flows for multiple exercise entries and progress navigation.
3. Run `npm test -- --runInBand`; expect every suite to pass.
4. Run `npm run typecheck`, `npm run lint`, and `npx expo-doctor`; expect no errors.
5. Start Expo with cache cleared and inspect the web render as a fast cross-platform visual smoke test.
6. Run iOS and Android where local simulators are available; record any environment-only limitation.
7. Review `git diff` and `git status` for unintended files.
8. Commit with `docs: add PeakSet release handoff`.

