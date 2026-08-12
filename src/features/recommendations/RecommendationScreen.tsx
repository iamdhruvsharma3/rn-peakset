import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { Alert, Animated, Easing, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { MetricPill } from '@/components/ui/MetricPill';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppData } from '@/data/AppDataProvider';
import { toLocalDateKey } from '@/domain/dates';
import type { ActivityLevel, EnergyEstimateSex, RecommendationGoal, RecommendationPace, RecommendationProfile } from '@/domain/models';
import { buildRecommendationPlan, calculateBmi, getTrendSuggestion, getWeightTrend, labelForGoal } from './engine';
import { usePeakTheme } from '@/theme/ThemeProvider';

const GOALS: { value: RecommendationGoal; label: string; body: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { value: 'fat_loss', label: 'Lose fat', body: 'Create a steady calorie deficit while protecting protein.', icon: 'trending-down' },
  { value: 'maintenance', label: 'Maintain / recomp', body: 'Keep energy steady and let training drive the change.', icon: 'remove' },
  { value: 'muscle_gain', label: 'Build muscle', body: 'A small surplus to support training and recovery.', icon: 'barbell' },
  { value: 'weight_gain', label: 'Gain weight', body: 'A measured surplus for a gradual upward trend.', icon: 'trending-up' },
  { value: 'clinician_guided', label: 'Clinician-guided', body: 'Track targets provided by your health professional.', icon: 'medical' },
];

const BUILDING_STEPS = [
  { title: 'Reading your starting point', body: 'Connecting your body metrics and goal.', icon: 'body-outline' as const },
  { title: 'Balancing your fuel', body: 'Setting daily calories and macro anchors.', icon: 'nutrition-outline' as const },
  { title: 'Tuning your hydration', body: 'Matching a practical water target to your rhythm.', icon: 'water-outline' as const },
];

function Field({ label, value, onChangeText, placeholder }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string }) {
  const { colors, font } = usePeakTheme();
  return (
    <View style={styles.field}>
      <AppText variant="caption" color={colors.textMuted} style={styles.fieldLabel}>{label.toUpperCase()}</AppText>
      <TextInput accessibilityLabel={label} keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={colors.textFaint} value={value} onChangeText={onChangeText} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.backgroundAlt, fontFamily: font.regular }]} />
    </View>
  );
}

function ProgressSteps({ active }: { active: number }) {
  const { colors } = usePeakTheme();
  return <View accessibilityLabel={`Step ${active + 1} of 4`} style={styles.progressSteps}>{[0, 1, 2, 3].map((step) => <View key={step} style={[styles.progressSegment, { backgroundColor: step <= active ? colors.primary : colors.border }]} />)}</View>;
}

function bmiLabel(value: number): string {
  if (value < 18.5) return 'Below reference range';
  if (value < 25) return 'Reference range';
  if (value < 30) return 'Above reference range';
  return 'Higher reference range';
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export default function RecommendationScreen() {
  const {
    bodyMeasurements, calorieEntries, waterEntries, dailyTargets, recommendationProfile, recommendationPlan, supplements, supplementLogs,
    saveBodyMeasurement, saveRecommendationProfile, saveRecommendationPlan, saveRecommendationCheckIn, setDailyTargets,
  } = useAppData();
  const { colors } = usePeakTheme();
  const latestMeasurement = bodyMeasurements.at(-1);
  const [editing, setEditing] = useState(!recommendationProfile || !recommendationPlan);
  const [wizardStep, setWizardStep] = useState(0);
  const [buildingStep, setBuildingStep] = useState<number | null>(null);
  const [age, setAge] = useState(recommendationProfile ? String(recommendationProfile.ageYears) : '');
  const [height, setHeight] = useState(recommendationProfile ? String(recommendationProfile.heightCm) : '');
  const [weight, setWeight] = useState(latestMeasurement?.bodyWeightKg ? String(latestMeasurement.bodyWeightKg) : '');
  const [goal, setGoal] = useState<RecommendationGoal>(recommendationPlan?.goal ?? 'muscle_gain');
  const [pace, setPace] = useState<RecommendationPace>(recommendationPlan?.pace ?? 'conservative');
  const [sex, setSex] = useState<EnergyEstimateSex>(recommendationProfile?.sexForEnergyEstimate ?? 'not_specified');
  const [activity, setActivity] = useState<ActivityLevel>(recommendationProfile?.activityLevel ?? 'moderate');
  const [trainingDays, setTrainingDays] = useState(recommendationProfile ? String(recommendationProfile.trainingDaysPerWeek) : '3');
  const [working, setWorking] = useState(false);
  const [cardMotion] = useState(() => new Animated.Value(1));

  const todayTotals = useMemo(() => ({
    calories: calorieEntries.reduce((total, item) => total + item.calories, 0),
    protein: calorieEntries.reduce((total, item) => total + item.proteinG, 0),
    water: waterEntries.reduce((total, item) => total + item.amountMl, 0),
  }), [calorieEntries, waterEntries]);
  const trend = useMemo(() => getWeightTrend(bodyMeasurements), [bodyMeasurements]);
  const bmi = recommendationProfile && trend.latestKg ? calculateBmi(trend.latestKg, recommendationProfile.heightCm) : null;
  const suggestion = recommendationPlan ? getTrendSuggestion(recommendationPlan, bodyMeasurements) : null;
  const building = buildingStep === null ? null : BUILDING_STEPS[buildingStep] ?? BUILDING_STEPS[0]!;

  const animateCard = (nextStep: number) => {
    cardMotion.setValue(0);
    setWizardStep(nextStep);
    void Haptics.selectionAsync();
    Animated.timing(cardMotion, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  const hasValidBasics = () => {
    const ageValue = Number(age);
    const heightValue = Number(height);
    const weightValue = Number(weight);
    return Number.isInteger(ageValue) && ageValue >= 18 && ageValue <= 120 && Number.isFinite(heightValue) && heightValue >= 120 && heightValue <= 250 && Number.isFinite(weightValue) && weightValue >= 30 && weightValue <= 400;
  };

  const next = () => {
    if (wizardStep === 1 && !hasValidBasics()) {
      Alert.alert('Check your basics', 'Use an adult age, height, and weight before continuing.');
      return;
    }
    animateCard(Math.min(3, wizardStep + 1));
  };

  const persistPlan = async () => {
    const ageValue = Number(age);
    const heightValue = Number(height);
    const weightValue = Number(weight);
    const trainingValue = Number(trainingDays);
    if (!hasValidBasics() || !Number.isInteger(trainingValue) || trainingValue < 0 || trainingValue > 7) {
      Alert.alert('Check your plan', 'Set your training days between 0 and 7 before building your plan.');
      return;
    }
    setWorking(true);
    setBuildingStep(0);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await pause(650);
      setBuildingStep(1);
      await pause(650);
      setBuildingStep(2);
      await pause(650);
      const clinicianGuided = goal === 'clinician_guided';
      const profile: Omit<RecommendationProfile, 'id' | 'createdAt' | 'updatedAt'> = { ageYears: ageValue, heightCm: heightValue, sexForEnergyEstimate: sex, activityLevel: activity, trainingDaysPerWeek: trainingValue, dietStyle: '', needsClinicalReview: clinicianGuided, clinicianGuided };
      const calculationProfile: RecommendationProfile = { id: 'default', ...profile, createdAt: '', updatedAt: '' };
      const nextPlan = clinicianGuided
        ? { goal: 'clinician_guided' as const, pace, source: 'clinician_guided' as const, bmrKcal: null, maintenanceKcal: null, calorieTarget: dailyTargets.calories, proteinTargetG: dailyTargets.proteinG, carbsTargetG: dailyTargets.carbsG, fatsTargetG: dailyTargets.fatsG, waterTargetMl: dailyTargets.waterMl }
        : buildRecommendationPlan(calculationProfile, weightValue, goal, pace);
      const today = toLocalDateKey();
      const sameDay = bodyMeasurements.find((item) => item.measuredOn === today);
      await saveBodyMeasurement({ measuredOn: today, bodyWeightKg: weightValue, waistCm: sameDay?.waistCm ?? null, chestCm: sameDay?.chestCm ?? null, armCm: sameDay?.armCm ?? null, thighCm: sameDay?.thighCm ?? null });
      await saveRecommendationProfile(profile);
      await saveRecommendationPlan(nextPlan);
      await setDailyTargets({ calories: nextPlan.calorieTarget, proteinG: nextPlan.proteinTargetG, carbsG: nextPlan.carbsTargetG, fatsG: nextPlan.fatsTargetG, waterMl: nextPlan.waterTargetMl, deload: dailyTargets.deload });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditing(false);
    } catch {
      Alert.alert('Plan not saved', 'PeakSet could not save this local plan. Please try again.');
    } finally {
      setBuildingStep(null);
      setWorking(false);
    }
  };

  const acceptAdjustment = async () => {
    if (!recommendationPlan || !suggestion?.adjustmentKcal) return;
    const nextCalories = recommendationPlan.calorieTarget + suggestion.adjustmentKcal;
    const nextCarbs = Math.max(40, recommendationPlan.carbsTargetG + Math.round(suggestion.adjustmentKcal / 4));
    setWorking(true);
    try {
      await saveRecommendationPlan({ ...recommendationPlan, calorieTarget: nextCalories, carbsTargetG: nextCarbs });
      await setDailyTargets({ calories: nextCalories, proteinG: recommendationPlan.proteinTargetG, carbsG: nextCarbs, fatsG: recommendationPlan.fatsTargetG, waterMl: recommendationPlan.waterTargetMl, deload: dailyTargets.deload });
      await saveRecommendationCheckIn({ checkedOn: toLocalDateKey(), weightTrendKg: trend.weeklyChangeKg, proposedAdjustmentKcal: suggestion.adjustmentKcal, decision: 'accepted', rationale: suggestion.rationale });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert('Adjustment not applied', 'Your plan was left unchanged. Please try again.');
    } finally {
      setWorking(false);
    }
  };

  const beginEditing = () => {
    if (recommendationProfile) {
      setAge(String(recommendationProfile.ageYears));
      setHeight(String(recommendationProfile.heightCm));
      setSex(recommendationProfile.sexForEnergyEstimate);
      setActivity(recommendationProfile.activityLevel);
      setTrainingDays(String(recommendationProfile.trainingDaysPerWeek));
      setGoal(recommendationPlan?.goal ?? 'muscle_gain');
      setPace(recommendationPlan?.pace ?? 'conservative');
      if (latestMeasurement?.bodyWeightKg) setWeight(String(latestMeasurement.bodyWeightKg));
    }
    setWizardStep(0);
    setEditing(true);
  };

  const wizardBody = () => {
    if (wizardStep === 0) return <>
      <AppText variant="title">What are we building toward?</AppText>
      <AppText color={colors.textMuted}>Choose the outcome you want PeakSet to calibrate around.</AppText>
      <View style={styles.goalList}>{GOALS.map((option) => {
        const active = goal === option.value;
        return <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => { setGoal(option.value); void Haptics.selectionAsync(); }} style={({ pressed }) => [styles.goalCard, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? `${colors.primary}16` : colors.backgroundAlt }, pressed && styles.pressed]}>
          <View style={[styles.goalIcon, { backgroundColor: active ? `${colors.primary}26` : colors.surface }]}><Ionicons name={option.icon} color={active ? colors.primary : colors.textMuted} size={21} /></View>
          <View style={styles.goalCopy}><AppText variant="heading" color={active ? colors.primary : colors.text}>{option.label}</AppText><AppText variant="caption" color={colors.textMuted}>{option.body}</AppText></View>
          <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} color={active ? colors.primary : colors.textFaint} size={22} />
        </Pressable>;
      })}</View>
    </>;
    if (wizardStep === 1) return <>
      <AppText variant="title">Give us the baseline.</AppText>
      <AppText color={colors.textMuted}>These three numbers create your starting point. You can revise them whenever you like.</AppText>
      <View style={styles.twoColumns}><Field label="Age" value={age} onChangeText={setAge} placeholder="28" /><Field label="Height (cm)" value={height} onChangeText={setHeight} placeholder="180" /></View>
      <Field label="Current weight (kg)" value={weight} onChangeText={setWeight} placeholder="80" />
      <View style={[styles.tipCard, { backgroundColor: `${colors.secondary}12`, borderColor: `${colors.secondary}44` }]}><Ionicons name="scale-outline" color={colors.secondary} size={19} /><AppText color={colors.textMuted} style={styles.tipText}>We use the weight trend—not one noisy weigh-in—to guide future changes.</AppText></View>
    </>;
    if (wizardStep === 2) return <>
      <AppText variant="title">What does your week look like?</AppText>
      <AppText color={colors.textMuted}>This tunes the initial estimate before your own logged trend takes over.</AppText>
      <AppText variant="label" color={colors.textMuted} style={styles.formLabel}>DAILY ACTIVITY</AppText>
      <SegmentedControl value={activity} options={[{ value: 'low', label: 'Low' }, { value: 'light', label: 'Light' }, { value: 'moderate', label: 'Active' }, { value: 'high', label: 'High' }]} onChange={(value) => { setActivity(value); void Haptics.selectionAsync(); }} />
      <Field label="Training days each week" value={trainingDays} onChangeText={setTrainingDays} placeholder="3" />
      <AppText variant="label" color={colors.textMuted} style={styles.formLabel}>METABOLISM INPUT · OPTIONAL</AppText>
      <SegmentedControl value={sex} options={[{ value: 'female', label: 'Female ref.' }, { value: 'male', label: 'Male ref.' }, { value: 'not_specified', label: 'Skip' }]} onChange={setSex} />
      <AppText variant="caption" color={colors.textFaint} style={styles.helper}>This only selects the starting energy-estimate equation. Skip uses a neutral midpoint, and your trend refines the plan over time.</AppText>
    </>;
    return <>
      <View style={[styles.readyMark, { backgroundColor: `${colors.primary}18` }]}><Ionicons name="sparkles" color={colors.primary} size={34} /></View>
      <AppText variant="title" style={styles.readyTitle}>Ready to build your plan.</AppText>
      <AppText color={colors.textMuted} style={styles.readyBody}>PeakSet will create starting targets, connect them to Fuel, and then wait for enough trend data before suggesting any changes.</AppText>
      <GlassCard style={[styles.reviewCard, { borderColor: colors.border }]}>
        <View style={styles.reviewRow}><AppText variant="caption" color={colors.textMuted}>GOAL</AppText><AppText variant="heading">{labelForGoal(goal)}</AppText></View>
        <View style={[styles.reviewDivider, { backgroundColor: colors.border }]} />
        <View style={styles.reviewRow}><AppText variant="caption" color={colors.textMuted}>PACE</AppText><AppText variant="heading">{pace === 'conservative' ? 'Conservative' : 'Standard'}</AppText></View>
        <View style={[styles.reviewDivider, { backgroundColor: colors.border }]} />
        <View style={styles.reviewRow}><AppText variant="caption" color={colors.textMuted}>TRAINING</AppText><AppText variant="heading">{trainingDays} days / week</AppText></View>
      </GlassCard>
      {goal !== 'clinician_guided' ? <><AppText variant="label" color={colors.textMuted} style={styles.formLabel}>PACE</AppText><SegmentedControl value={pace} options={[{ value: 'conservative', label: 'Conservative' }, { value: 'standard', label: 'Standard' }]} onChange={setPace} /></> : <View style={[styles.tipCard, { backgroundColor: `${colors.warning}14`, borderColor: `${colors.warning}55` }]}><Ionicons name="shield-checkmark-outline" color={colors.warning} size={19} /><AppText color={colors.textMuted} style={styles.tipText}>Clinician-guided plans keep your existing Fuel targets manual—PeakSet will only help you track them.</AppText></View>}
    </>;
  };

  return <Screen>
    <View style={styles.topRow}><View><AppText variant="label" color={colors.primary} style={styles.eyebrow}>PEAKSET / COACH</AppText><AppText variant="display" style={styles.title}>{editing ? 'Build your starting plan.' : 'Make the log work for you.'}</AppText></View><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.close, { borderColor: colors.border }]}><Ionicons name="close" color={colors.text} size={22} /></Pressable></View>
    {buildingStep !== null && building ? <View style={styles.builder} accessibilityLiveRegion="polite"><View style={[styles.builderOrb, { borderColor: colors.primary, backgroundColor: `${colors.primary}10` }]}><Ionicons name={building.icon} color={colors.primary} size={39} /></View><AppText variant="title" style={styles.builderTitle}>{building.title}</AppText><AppText color={colors.textMuted} style={styles.builderBody}>{building.body}</AppText><View style={styles.builderList}>{BUILDING_STEPS.map((step, index) => <View key={step.title} style={styles.builderRow}><Ionicons name={index < buildingStep ? 'checkmark-circle' : index === buildingStep ? 'radio-button-on' : 'ellipse-outline'} color={index <= buildingStep ? colors.primary : colors.textFaint} size={19} /><AppText color={index <= buildingStep ? colors.text : colors.textFaint}>{step.title}</AppText></View>)}</View></View> : editing ? <>
      <AppText color={colors.textMuted} style={styles.subtitle}>A few focused choices now. Better targets and calmer progress later.</AppText>
      <View style={styles.wizardHeader}><AppText variant="caption" color={colors.textMuted}>STEP {wizardStep + 1} OF 4</AppText><AppText variant="caption" color={colors.primary}>{['GOAL', 'BASELINE', 'RHYTHM', 'REVIEW'][wizardStep]}</AppText></View>
      <ProgressSteps active={wizardStep} />
      <Animated.View style={[styles.wizardCard, { opacity: cardMotion, transform: [{ translateY: cardMotion.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{wizardBody()}</Animated.View>
      <View style={styles.wizardActions}>{wizardStep ? <Pressable accessibilityRole="button" accessibilityLabel="Previous step" disabled={working} onPress={() => animateCard(wizardStep - 1)} style={[styles.backButton, { borderColor: colors.border }]}><Ionicons name="arrow-back" color={colors.textMuted} size={19} /><AppText variant="caption" color={colors.textMuted} style={styles.backText}>BACK</AppText></Pressable> : <View style={styles.actionSpacer} />}{wizardStep < 3 ? <Pressable accessibilityRole="button" accessibilityLabel="Next step" onPress={next} style={[styles.nextButton, { backgroundColor: colors.primary }]}><AppText variant="heading" color={colors.primaryText}>Continue</AppText><Ionicons name="arrow-forward" color={colors.primaryText} size={19} /></Pressable> : <View style={styles.buildButtonWrap}><GradientButton label="Build my plan" disabled={working} onPress={() => void persistPlan()} icon={<Ionicons name="sparkles" color={colors.primaryText} size={18} />} /></View>}</View>
    </> : recommendationPlan ? <>
      <AppText color={colors.textMuted} style={styles.subtitle}>Clear targets today. Small, explainable adjustments only when your trend earns them.</AppText>
      <GlassCard style={[styles.hero, { borderColor: `${colors.primary}66` }]}><View style={styles.heroTop}><View><AppText variant="label" color={colors.primary} style={styles.eyebrow}>{recommendationPlan.source === 'clinician_guided' ? 'CLINICIAN-GUIDED PLAN' : `${labelForGoal(recommendationPlan.goal).toUpperCase()} PLAN`}</AppText><AppText variant="title" style={styles.heroTitle}>{recommendationPlan.calorieTarget.toLocaleString()} kcal <AppText variant="caption" color={colors.textMuted}>DAILY TARGET</AppText></AppText></View><MetricPill tone="positive" label={recommendationPlan.pace.toUpperCase()} /></View><View style={styles.targetGrid}><View><AppText variant="metric">{recommendationPlan.proteinTargetG} g</AppText><AppText variant="caption" color={colors.textMuted}>PROTEIN</AppText></View><View><AppText variant="metric">{recommendationPlan.waterTargetMl / 1000} L</AppText><AppText variant="caption" color={colors.textMuted}>WATER</AppText></View><View><AppText variant="metric">{recommendationPlan.carbsTargetG} g</AppText><AppText variant="caption" color={colors.textMuted}>CARBS</AppText></View></View></GlassCard>
      <View style={styles.todayHeader}><AppText variant="heading">Today’s focus</AppText><Pressable accessibilityRole="button" accessibilityLabel="Open Fuel tracker" onPress={() => router.push('/fuel')}><AppText variant="caption" color={colors.secondary} style={styles.link}>OPEN FUEL</AppText></Pressable></View><GlassCard style={styles.focusCard}><View style={[styles.focusIcon, { backgroundColor: `${colors.secondary}16` }]}><Ionicons name="nutrition-outline" color={colors.secondary} size={23} /></View><View style={styles.focusCopy}><AppText variant="heading">{Math.max(0, recommendationPlan.proteinTargetG - Math.round(todayTotals.protein))} g protein remaining</AppText><AppText variant="caption" color={colors.textMuted}>{Math.max(0, recommendationPlan.calorieTarget - todayTotals.calories).toLocaleString()} kcal and {Math.max(0, recommendationPlan.waterTargetMl - todayTotals.water)} ml water remain today.</AppText></View></GlassCard>
      <View style={styles.metricRow}><GlassCard style={styles.metricCard}><AppText variant="metric">{bmi ? bmi.toFixed(1) : '—'}</AppText><AppText variant="caption" color={colors.textMuted}>BMI · {bmi ? bmiLabel(bmi) : 'Add a weigh-in'}</AppText></GlassCard><GlassCard style={styles.metricCard}><AppText variant="metric">{trend.weeklyChangeKg === null ? '—' : `${trend.weeklyChangeKg > 0 ? '+' : ''}${trend.weeklyChangeKg.toFixed(1)} kg`}</AppText><AppText variant="caption" color={colors.textMuted}>7-DAY TREND</AppText></GlassCard></View>
      <GlassCard style={styles.checkinCard}><View style={styles.sectionTitle}><Ionicons name="analytics-outline" color={colors.secondary} size={20} /><AppText variant="heading">Weekly check-in</AppText></View><AppText color={colors.textMuted}>{suggestion?.rationale}</AppText>{suggestion?.adjustmentKcal ? <GradientButton label={`${suggestion.adjustmentKcal > 0 ? 'Add' : 'Reduce'} ${Math.abs(suggestion.adjustmentKcal)} kcal`} disabled={working} onPress={() => void acceptAdjustment()} /> : null}</GlassCard>
      <GlassCard style={styles.supplementCard}><View style={[styles.focusIcon, { backgroundColor: `${colors.primary}16` }]}><Ionicons name="medical-outline" color={colors.primary} size={22} /></View><View style={styles.focusCopy}><AppText variant="heading">Supplement routine</AppText><AppText variant="caption" color={colors.textMuted}>{supplementLogs.length} of {supplements.length} logged today. PeakSet tracks the schedule you choose—it does not prescribe doses.</AppText></View><Pressable accessibilityRole="button" accessibilityLabel="Open supplement tracker" onPress={() => router.push('/fuel')}><Ionicons name="arrow-forward" color={colors.primary} size={21} /></Pressable></GlassCard>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit recommendation plan" onPress={beginEditing} style={[styles.editPlan, { borderColor: colors.border }]}><Ionicons name="options-outline" color={colors.textMuted} size={19} /><AppText variant="caption" color={colors.textMuted} style={styles.link}>EDIT STARTING ASSUMPTIONS</AppText></Pressable>
    </> : null}
    <AppText variant="caption" color={colors.textFaint} style={styles.disclaimer}>For healthy adults. Estimates are not medical advice, and BMI is not a body-fat measurement.</AppText>
  </Screen>;
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, eyebrow: { fontWeight: '700', letterSpacing: 1.5 }, title: { marginTop: 8, maxWidth: 290 }, subtitle: { marginTop: 8, maxWidth: 345 }, close: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, wizardHeader: { marginTop: 24, flexDirection: 'row', justifyContent: 'space-between' }, progressSteps: { flexDirection: 'row', gap: 5, marginTop: 8 }, progressSegment: { flex: 1, height: 4, borderRadius: 3 }, wizardCard: { marginTop: 24, gap: 15 }, goalList: { gap: 9 }, goalCard: { minHeight: 78, padding: 12, borderWidth: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 11 }, goalIcon: { width: 45, height: 45, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, goalCopy: { flex: 1, gap: 3 }, twoColumns: { flexDirection: 'row', gap: 10 }, field: { flex: 1, gap: 6 }, fieldLabel: { fontWeight: '700', letterSpacing: 1 }, input: { minHeight: 51, borderRadius: 13, borderWidth: 1, paddingHorizontal: 12, fontSize: 16 }, formLabel: { marginTop: 4, fontWeight: '700', letterSpacing: 1.1 }, helper: { marginTop: -4, lineHeight: 18 }, tipCard: { padding: 12, borderWidth: 1, borderRadius: 13, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }, tipText: { flex: 1, fontSize: 13, lineHeight: 19 }, readyMark: { width: 70, height: 70, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }, readyTitle: { marginTop: 3 }, readyBody: { lineHeight: 22 }, reviewCard: { gap: 12, borderWidth: 1 }, reviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, reviewDivider: { height: 1 }, wizardActions: { marginTop: 25, minHeight: 56, flexDirection: 'row', gap: 10 }, actionSpacer: { width: 98 }, backButton: { width: 98, borderWidth: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }, backText: { fontWeight: '700' }, nextButton: { flex: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, buildButtonWrap: { flex: 1 }, builder: { alignItems: 'center', paddingTop: 70 }, builderOrb: { width: 104, height: 104, borderRadius: 52, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, builderTitle: { marginTop: 25, textAlign: 'center' }, builderBody: { marginTop: 7, textAlign: 'center', maxWidth: 290 }, builderList: { alignSelf: 'stretch', marginTop: 34, gap: 16 }, builderRow: { flexDirection: 'row', alignItems: 'center', gap: 11 }, hero: { marginTop: 25, gap: 20, borderWidth: 1 }, heroTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, heroTitle: { marginTop: 7 }, targetGrid: { flexDirection: 'row', justifyContent: 'space-between' }, todayHeader: { marginTop: 28, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, link: { fontWeight: '700', letterSpacing: 0.7 }, focusCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, focusIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, focusCopy: { flex: 1, gap: 3 }, metricRow: { flexDirection: 'row', gap: 10, marginTop: 10 }, metricCard: { flex: 1, minHeight: 90, justifyContent: 'center', gap: 4 }, checkinCard: { marginTop: 10, gap: 12 }, sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 }, supplementCard: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }, editPlan: { marginTop: 20, minHeight: 48, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, disclaimer: { marginTop: 13, lineHeight: 18, textAlign: 'center', paddingHorizontal: 8 }, pressed: { opacity: 0.67 },
});
