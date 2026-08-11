# PeakSet release checklist

## Automated

- [ ] `npm ci`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test:ci`
- [ ] `npx expo-doctor`

## Core workout loop

- [ ] Fresh install reaches the Today empty state without an error.
- [ ] Add Exercise opens the picker and focuses search.
- [ ] Select an exercise, enter weight/reps, and save.
- [ ] Save & add next returns to the picker and keeps the workout moving.
- [ ] Re-logging the same exercise/day updates the entry instead of duplicating it.
- [ ] Edit, delete, and undo behave correctly.
- [ ] Previous values prefill on a later date.

## Progress and records

- [ ] Weight, reps, and estimated 1RM metrics render correctly.
- [ ] Sparse history shows the single-point guidance state.
- [ ] 1M, 3M, 6M, 1Y, and All filters include the expected dates.
- [ ] Weight PR, reps-at-weight PR, and estimated-strength PR labels match known fixtures.
- [ ] kg/lb switching converts display values without changing canonical stored values.

## Local data safety

- [ ] Force-quit and relaunch preserves all entries and preferences.
- [ ] JSON backup exports a restorable file.
- [ ] Invalid JSON restore is rejected without changing existing data.
- [ ] Valid restore replaces the database atomically.
- [ ] CSV opens correctly in a spreadsheet app.
- [ ] Reset requires confirmation and clears only PeakSet user data.
- [ ] Airplane-mode smoke test passes every core workflow.

## Device and accessibility QA

- [ ] Current iPhone small/large sizes and one current Android phone size.
- [ ] Dark, light, and system appearance.
- [ ] Dynamic type at default and large accessibility sizes.
- [ ] VoiceOver and TalkBack announce controls and values clearly.
- [ ] Keyboard avoids numeric fields and note input.
- [ ] All important touch targets remain at least 44×44 points.
- [ ] Reduce Motion and increased-contrast settings remain usable.

## Distribution

- [ ] Confirm bundle/application ID `com.peakset.personal`.
- [ ] Confirm version/build numbers and privacy declarations.
- [ ] Generate signed iOS and Android builds.
- [ ] Install release builds on physical devices and repeat the smoke flow.
- [ ] Keep one exported JSON backup before upgrading an existing install.
