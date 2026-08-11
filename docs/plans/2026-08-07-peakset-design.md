# PeakSet Product and Technical Design

**Date:** 2026-08-07  
**Status:** Approved

## Product goal

PeakSet is an offline-first iOS and Android application for recording the best set performed for each exercise on a given day. A best set consists of the heaviest weight used and the repetitions completed at that weight. The application makes this entry fast enough to use comfortably between sets and turns the history into clear progressive-overload charts and personal-record insights.

## Governing UX principle

After an exercise is selected, recording its result should normally take about three taps. Previous values are prefilled, numeric controls are large enough for one-handed use, and saving can immediately continue to the next exercise.

## Release-one scope

- Record multiple exercises on the same day.
- Keep one top-set entry per exercise per calendar day.
- Prefill the most recent weight and repetitions.
- Edit or delete an entry and undo a recent deletion.
- Include a starter exercise library organized by muscle group.
- Support favorites, recents, search, and custom exercises.
- Show weight, repetition, and estimated-one-rep-max history.
- Detect weight, repetition-at-weight, and estimated-strength records.
- Support kilograms and pounds without corrupting historical comparisons.
- Export and restore a JSON backup and export history as CSV.
- Work without an account, server, analytics service, or network connection.

Detailed set-by-set logging, programs, social features, rest timers, wearable integration, and cloud synchronization are explicitly outside release one.

## Navigation and screens

The application uses four primary destinations:

1. **Today** presents the current day's entries and the primary Add Exercise action. Each entry shows weight, repetitions, comparison with the previous result, and record status.
2. **Progress** presents aggregate metrics and an exercise selector. The selected exercise shows an interactive line/area chart, time-range controls, metric controls, personal records, and recent history.
3. **Exercises** provides search, muscle-group filters, favorites, the starter library, and custom-exercise management.
4. **Settings** manages units, appearance, backup, restore, CSV export, and destructive reset.

The quick-entry flow is a modal sheet. It begins with recent and favorite exercises, supports search, and then displays large weight and repetition controls with previous-performance context. Save & Add Next returns to exercise selection; Save closes the sheet.

## Record definitions

- **Weight PR:** The heaviest normalized weight ever recorded for the exercise.
- **Rep PR:** The greatest repetition count ever recorded at the same normalized weight.
- **Estimated-strength PR:** The highest Epley estimate, calculated as `weight × (1 + reps / 30)`.

The estimated-strength metric makes results comparable when weight rises while repetitions fall, or repetitions rise at the same weight.

## Visual system

The interface is dark-first and uses near-black navy surfaces, electric violet and cyan accents, large numeric typography, restrained glow, gradient progress cards, subtle grid textures, smooth charts, and small record celebrations. High contrast, clear hierarchy, large touch targets, reduced-motion support, and color-independent status labels preserve usability and accessibility.

## Architecture

The application uses Expo, React Native, TypeScript, and Expo Router. `expo-sqlite` provides durable local persistence. A repository layer owns SQL and migrations; domain services calculate records, trends, unit conversions, and chart data. UI state remains separate from persisted workout data.

Animated charts use `react-native-gifted-charts`, with React Native Reanimated for interface transitions and Expo Haptics for deliberate feedback. Zod validates inputs and imported backups.

## Data model

### exercises

- `id`: stable text identifier
- `name`: display name
- `muscle_group`: normalized category
- `is_custom`: boolean
- `is_favorite`: boolean
- `is_archived`: boolean
- `created_at` and `updated_at`: ISO timestamps

### daily_performances

- `id`: stable text identifier
- `exercise_id`: foreign key
- `performed_on`: local calendar date in `YYYY-MM-DD`
- `weight_kg`: normalized decimal weight
- `reps`: positive integer
- `note`: optional short text
- `created_at` and `updated_at`: ISO timestamps

The pair `(exercise_id, performed_on)` is unique. Logging the same exercise again on the same date updates the existing row.

### preferences

- `key`: preference name
- `value`: serialized preference value

Schema migrations are versioned through SQLite's user version.

## Data flow

Input values are validated, converted from the active display unit into kilograms, and written through a prepared statement inside a transaction. Read models join performances to exercises and calculate prior-result differences and record types. Progress queries return ordered normalized points; presentation converts them into the current display unit.

Import first validates the complete document, writes inside a transaction, and rolls back on failure. Export creates a versioned JSON document so future releases can migrate older backups.

## Reliability and error handling

- Invalid or empty values cannot be saved.
- Duplicate daily entries become intentional updates.
- Database operations display concise, recoverable error states.
- A recent deletion is recoverable through undo.
- Imports never partially modify the database.
- Destructive reset requires explicit confirmation.
- Database migrations preserve workout history.
- Empty, loading, and failure states exist for every data-driven screen.

## Testing strategy

- Unit tests cover unit conversion, Epley estimates, comparison messages, personal-record detection, chart transformation, validation, and date handling.
- Repository tests cover migrations, unique-entry upserts, history ordering, edits, deletes, and backup round trips.
- Component tests cover quick entry, exercise search, metric switching, empty states, and accessibility labels.
- Device-flow tests cover adding several exercises, updating a same-day entry, reopening the app, viewing progress, switching units, and backup/restore.
- Manual verification covers representative small and large iOS and Android devices, dark and light themes, reduced motion, and airplane mode.

## Acceptance criteria

- The application runs on iOS and Android.
- A user can record multiple exercises for a day with top weight and repetitions.
- Previous values are prefilled and the main entry flow is comfortable with one hand.
- Weight, repetition-at-weight, and estimated-strength records are correct.
- Every exercise has readable historical charts and recent history.
- Entries and custom exercises can be edited and removed safely.
- Kilograms and pounds display and convert correctly.
- Data remains after an application restart.
- History can be exported, backed up, and restored.
- Core functionality works in airplane mode.

