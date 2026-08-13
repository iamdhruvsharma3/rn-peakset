import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { estimateNutrition, type NutritionEstimate } from '@/services/nutritionAi';
import { usePeakTheme } from '@/theme/ThemeProvider';

function ProgressRing({
  progress,
  value,
  label,
  color,
}: {
  progress: number;
  value: string;
  label: string;
  color: string;
}) {
  const { colors } = usePeakTheme();
  const size = 112;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalized = Math.max(0, Math.min(progress, 1));
  return (
    <View style={styles.ringWrap} accessible accessibilityLabel={`${label}: ${value}`}>
      <Svg width={size} height={size} style={styles.ringSvg}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.border} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - normalized)}
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.ringText} pointerEvents="none">
        <AppText variant="heading">{value}</AppText>
        <AppText variant="caption" color={colors.textMuted}>{label}</AppText>
      </View>
    </View>
  );
}

function InlineInput({
  label,
  value,
  onChangeText,
  placeholder,
  numeric = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  numeric?: boolean;
}) {
  const { colors, font } = usePeakTheme();
  return (
    <View style={styles.inputGroup}>
      <AppText variant="caption" color={colors.textMuted} style={styles.inputLabel}>{label.toUpperCase()}</AppText>
      <TextInput
        accessibilityLabel={label}
        keyboardType={numeric ? 'number-pad' : 'default'}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        value={value}
        onChangeText={onChangeText}
        style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.backgroundAlt, fontFamily: font.regular }]}
      />
    </View>
  );
}

export default function FuelScreen() {
  const {
    calorieEntries,
    waterEntries,
    supplements,
    supplementLogs,
    dailyTargets,
    addCalorie,
    removeCalorie,
    addWater,
    removeWater,
    addSupplement,
    toggleSupplement,
    archiveCustomSupplement,
    setDailyTargets,
    foodShortcuts,
    toggleFoodShortcut,
  } = useAppData();
  const { colors, font } = usePeakTheme();
  const [showMealForm, setShowMealForm] = useState(false);
  const [showSupplementForm, setShowSupplementForm] = useState(false);
  const [editingTargets, setEditingTargets] = useState(false);
  const [mealName, setMealName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [supplementName, setSupplementName] = useState('');
  const [dosage, setDosage] = useState('');
  const [calorieTarget, setCalorieTarget] = useState(String(dailyTargets.calories));
  const [waterTarget, setWaterTarget] = useState(String(dailyTargets.waterMl));
  const [proteinTarget, setProteinTarget] = useState(String(dailyTargets.proteinG));
  const [carbsTarget, setCarbsTarget] = useState(String(dailyTargets.carbsG));
  const [fatsTarget, setFatsTarget] = useState(String(dailyTargets.fatsG));
  const [saving, setSaving] = useState(false);
  const [aiDescription, setAiDescription] = useState('');
  const [aiEstimate, setAiEstimate] = useState<NutritionEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [saveAsShortcut, setSaveAsShortcut] = useState(false);
  const [aiPhotoUri, setAiPhotoUri] = useState<string | null>(null);

  const totals = useMemo(() => ({
    calories: calorieEntries.reduce((sum, item) => sum + item.calories, 0),
    protein: calorieEntries.reduce((sum, item) => sum + item.proteinG, 0),
    carbs: calorieEntries.reduce((sum, item) => sum + item.carbsG, 0),
    fats: calorieEntries.reduce((sum, item) => sum + item.fatsG, 0),
    waterMl: waterEntries.reduce((sum, item) => sum + item.amountMl, 0),
  }), [calorieEntries, waterEntries]);
  const takenIds = useMemo(
    () => new Set(supplementLogs.map((item) => item.supplementId)),
    [supplementLogs],
  );
  const supplementsTaken = supplements.filter((item) => takenIds.has(item.id)).length;
  const calorieRemaining = Math.max(0, dailyTargets.calories - totals.calories);
  const latestWaterEntry = waterEntries[0];

  const saveMeal = async () => {
    const calorieValue = Number(calories);
    const proteinValue = protein.trim() ? Number(protein) : 0;
    const carbsValue = carbs.trim() ? Number(carbs) : 0;
    const fatsValue = fats.trim() ? Number(fats) : 0;
    if (mealName.trim().length < 2 || !Number.isFinite(calorieValue) || calorieValue <= 0 || calorieValue > 10000) {
      Alert.alert('Check this meal', 'Add a meal name and calories between 1 and 10,000.');
      return;
    }
    if (![proteinValue, carbsValue, fatsValue].every((value) => Number.isFinite(value) && value >= 0 && value <= 1000)) {
      Alert.alert('Check macros', 'Macros must each be between 0 and 1,000 grams.');
      return;
    }
    setSaving(true);
    try {
      await addCalorie({ name: mealName, calories: calorieValue, proteinG: proteinValue, carbsG: carbsValue, fatsG: fatsValue, isShortcut: saveAsShortcut });
      setMealName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFats('');
      setAiDescription('');
      setAiEstimate(null);
      setSaveAsShortcut(false);
      setAiPhotoUri(null);
      setShowMealForm(false);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert('Meal not saved', 'Your local food log could not be updated.');
    } finally {
      setSaving(false);
    }
  };

  const applyEstimate = (estimate: NutritionEstimate) => {
    setAiEstimate(estimate);
    setMealName(estimate.name);
    setCalories(String(Math.round(estimate.calories)));
    setProtein(String(Math.round(estimate.proteinG)));
    setCarbs(String(Math.round(estimate.carbsG)));
    setFats(String(Math.round(estimate.fatsG)));
  };

  const scaleEstimate = (multiplier: number) => {
    if (!aiEstimate) return;
    setCalories(String(Math.round(aiEstimate.calories * multiplier)));
    setProtein(String(Math.round(aiEstimate.proteinG * multiplier)));
    setCarbs(String(Math.round(aiEstimate.carbsG * multiplier)));
    setFats(String(Math.round(aiEstimate.fatsG * multiplier)));
  };

  const requestEstimate = async (input: { description?: string; imageBase64?: string; imageMimeType?: string }) => {
    setEstimating(true);
    try {
      applyEstimate(await estimateNutrition(input));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (cause) {
      Alert.alert('AI estimate is busy', cause instanceof Error ? cause.message : 'Retry, edit manually, or use a saved meal.');
    } finally {
      setEstimating(false);
    }
  };

  const estimateFromPhoto = async (source: 'camera' | 'library') => {
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo permission needed', 'Allow access only if you want AI to estimate this meal photo.');
        return;
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.4, base64: true })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset) return;
      if (!asset.base64) {
        Alert.alert('Couldn’t prepare that photo', 'Try another image or log the meal manually.');
        return;
      }
      setAiPhotoUri(asset.uri);
      void requestEstimate({ description: aiDescription, imageBase64: asset.base64, imageMimeType: 'image/jpeg' });
    } catch {
      Alert.alert('Couldn’t prepare that photo', 'Try another image or log the meal manually.');
    }
  };

  const logWater = async (amountMl: number) => {
    try {
      await addWater(amountMl);
      await Haptics.selectionAsync();
    } catch {
      Alert.alert('Water not saved', 'Your local water log could not be updated.');
    }
  };

  const saveSupplement = async () => {
    if (supplementName.trim().length < 2) {
      Alert.alert('Name your supplement', 'Enter at least two characters.');
      return;
    }
    try {
      await addSupplement({ name: supplementName, dosage });
      setSupplementName('');
      setDosage('');
      setShowSupplementForm(false);
    } catch {
      Alert.alert('Supplement not saved', 'Use a unique name and try again.');
    }
  };

  const saveTargets = async () => {
    const nextCalories = Number(calorieTarget);
    const nextWater = Number(waterTarget);
    const nextProtein = Number(proteinTarget);
    const nextCarbs = Number(carbsTarget);
    const nextFats = Number(fatsTarget);
    if (!Number.isFinite(nextCalories) || nextCalories < 500 || nextCalories > 10000
      || !Number.isFinite(nextWater) || nextWater < 250 || nextWater > 15000
      || ![nextProtein, nextCarbs, nextFats].every((value) => Number.isFinite(value) && value > 0 && value <= 1000)) {
      Alert.alert('Check daily goals', 'Set valid calorie, water, protein, carbohydrate, and fat goals.');
      return;
    }
    await setDailyTargets({ calories: Math.round(nextCalories), waterMl: Math.round(nextWater), proteinG: Math.round(nextProtein), carbsG: Math.round(nextCarbs), fatsG: Math.round(nextFats), deload: dailyTargets.deload });
    setEditingTargets(false);
  };

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.primary} style={styles.eyebrow}>FUEL / DAILY</AppText>
          <AppText variant="display" style={styles.title}>Feed the work.</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit daily nutrition and water goals"
          onPress={() => setEditingTargets((value) => !value)}
          style={[styles.targetButton, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Ionicons name="options-outline" color={colors.textMuted} size={20} />
        </Pressable>
      </View>
      <AppText color={colors.textMuted} style={styles.subtitle}>Calories, hydration, and your supplement routine—one clean daily signal.</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Open recommendations" onPress={() => router.push('/recommendations')} style={[styles.coachLink, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Ionicons name="sparkles-outline" color={colors.primary} size={18} />
        <View style={styles.coachCopy}><AppText variant="heading">Recommendations</AppText><AppText variant="caption" color={colors.textMuted}>Set targets from your goal and trend</AppText></View>
        <Ionicons name="arrow-forward" color={colors.secondary} size={18} />
      </Pressable>

      {editingTargets ? (
        <GlassCard style={styles.targetEditor}>
          <View style={styles.formTitleRow}>
            <AppText variant="heading">Daily goals</AppText>
            <Pressable accessibilityRole="button" onPress={() => setEditingTargets(false)} hitSlop={8}>
              <Ionicons name="close" color={colors.textMuted} size={22} />
            </Pressable>
          </View>
          <View style={styles.twoColumns}>
            <InlineInput label="Calories" value={calorieTarget} onChangeText={setCalorieTarget} placeholder="2200" numeric />
            <InlineInput label="Water (ml)" value={waterTarget} onChangeText={setWaterTarget} placeholder="3000" numeric />
          </View>
          <View style={styles.threeColumns}>
            <InlineInput label="Protein (g)" value={proteinTarget} onChangeText={setProteinTarget} placeholder="160" numeric />
            <InlineInput label="Carbs (g)" value={carbsTarget} onChangeText={setCarbsTarget} placeholder="250" numeric />
            <InlineInput label="Fats (g)" value={fatsTarget} onChangeText={setFatsTarget} placeholder="70" numeric />
          </View>
          <GradientButton label="Save daily goals" onPress={() => void saveTargets()} />
        </GlassCard>
      ) : null}

      <GlassCard style={styles.overviewCard}>
        <View style={styles.ringsRow}>
          <ProgressRing
            progress={totals.calories / dailyTargets.calories}
            value={`${Math.round((totals.calories / dailyTargets.calories) * 100)}%`}
            label="CALORIES"
            color={colors.primary}
          />
          <ProgressRing
            progress={totals.waterMl / dailyTargets.waterMl}
            value={`${Math.round((totals.waterMl / dailyTargets.waterMl) * 100)}%`}
            label="WATER"
            color={colors.secondary}
          />
        </View>
        <View style={[styles.overviewRule, { backgroundColor: colors.border }]} />
        <View style={styles.overviewStats}>
          <View style={styles.overviewStat}><AppText variant="heading">{calorieRemaining}</AppText><AppText variant="caption" color={colors.textMuted}>KCAL LEFT</AppText></View>
          <View style={styles.overviewStat}><AppText variant="heading">{Math.round(totals.protein)}g</AppText><AppText variant="caption" color={colors.textMuted}>PROTEIN</AppText></View>
          <View style={styles.overviewStat}><AppText variant="heading">{supplementsTaken}/{supplements.length}</AppText><AppText variant="caption" color={colors.textMuted}>SUPPLEMENTS</AppText></View>
        </View>
        <View style={[styles.macroGrid, { borderTopColor: colors.border }]}>
          <AppText variant="caption" color={colors.textMuted}>P <AppText color={colors.text}>{Math.round(totals.protein)}/{dailyTargets.proteinG}g</AppText></AppText>
          <AppText variant="caption" color={colors.textMuted}>C <AppText color={colors.text}>{Math.round(totals.carbs)}/{dailyTargets.carbsG}g</AppText></AppText>
          <AppText variant="caption" color={colors.textMuted}>F <AppText color={colors.text}>{Math.round(totals.fats)}/{dailyTargets.fatsG}g</AppText></AppText>
        </View>
      </GlassCard>

      <View style={styles.sectionHeader}>
        <View>
          <AppText variant="label" color={colors.secondary} style={styles.sectionEyebrow}>CALORIE TRACKER</AppText>
          <AppText variant="title" style={styles.sectionTitle}>{totals.calories} <AppText color={colors.textMuted}>/ {dailyTargets.calories}</AppText></AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add meal"
          onPress={() => setShowMealForm((value) => !value)}
          style={[styles.addButton, { backgroundColor: colors.primary }]}
        >
          <Ionicons name={showMealForm ? 'close' : 'add'} color={colors.primaryText} size={24} />
        </Pressable>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${Math.min(100, (totals.calories / dailyTargets.calories) * 100)}%` }]} />
      </View>

      {showMealForm ? (
        <GlassCard style={styles.formCard}>
          <AppText variant="heading">Log food</AppText>
          <View style={[styles.aiPanel, { borderColor: colors.border, backgroundColor: colors.backgroundAlt }]}>
            <View style={styles.aiPanelTitle}><Ionicons name="sparkles-outline" color={colors.secondary} size={18} /><AppText variant="heading">Estimate with AI</AppText></View>
            <AppText variant="caption" color={colors.textMuted}>Describe a meal or choose a photo. Nothing is logged until you review and save it.</AppText>
            <TextInput accessibilityLabel="Meal description for AI nutrition estimate" value={aiDescription} onChangeText={setAiDescription} multiline placeholder="Banana shake with 2 bananas and 200 ml milk" placeholderTextColor={colors.textFaint} style={[styles.aiInput, { color: colors.text, borderColor: colors.border, fontFamily: font.regular }]} />
            <View style={styles.aiActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Estimate nutrition from meal description" disabled={estimating} onPress={() => void requestEstimate({ description: aiDescription })} style={[styles.aiAction, { borderColor: colors.border }, estimating && styles.disabled]}><Ionicons name="sparkles" color={colors.primary} size={16} /><AppText variant="caption">{estimating ? 'Estimating…' : 'Estimate text'}</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Choose meal photo for AI estimate" disabled={estimating} onPress={() => void estimateFromPhoto('library')} style={[styles.aiAction, { borderColor: colors.border }, estimating && styles.disabled]}><Ionicons name="images-outline" color={colors.secondary} size={16} /><AppText variant="caption">Photo</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Take meal photo for AI estimate" disabled={estimating} onPress={() => void estimateFromPhoto('camera')} style={[styles.aiIconAction, { borderColor: colors.border }, estimating && styles.disabled]}><Ionicons name="camera-outline" color={colors.secondary} size={18} /></Pressable>
            </View>
            {aiPhotoUri ? <View style={styles.photoPreviewRow}><Image source={{ uri: aiPhotoUri }} contentFit="cover" style={styles.photoPreview} accessibilityLabel="Meal photo selected for AI estimate" /><AppText variant="caption" color={colors.textMuted} style={styles.photoPreviewCopy}>Photo selected for this estimate only. It isn’t saved by PeakSet.</AppText><Pressable accessibilityRole="button" accessibilityLabel="Remove selected meal photo" onPress={() => setAiPhotoUri(null)} style={styles.removePhotoButton}><Ionicons name="close" color={colors.textMuted} size={18} /></Pressable></View> : null}
            {aiEstimate ? <View style={[styles.estimateResult, { borderTopColor: colors.border }]}>
              <AppText variant="caption" color={colors.textMuted}>AI ESTIMATE · {aiEstimate.confidence.toUpperCase()} CONFIDENCE · REVIEW BEFORE SAVING</AppText>
              {aiEstimate.ingredients.map((ingredient, index) => <View key={`${ingredient.name}-${index}`} style={styles.ingredientRow}><AppText variant="caption">{ingredient.name} · {ingredient.amount}</AppText><AppText variant="caption" color={colors.textMuted}>{ingredient.calories} kcal</AppText></View>)}
              {aiEstimate.assumptions.map((assumption) => <AppText key={assumption} variant="caption" color={colors.textMuted}>• {assumption}</AppText>)}
              <View style={styles.portionRow}>{[0.5, 1, 1.5, 2].map((multiplier) => <Pressable key={multiplier} accessibilityRole="button" accessibilityLabel={`Set ${multiplier} times portion`} onPress={() => scaleEstimate(multiplier)} style={[styles.portionButton, { borderColor: colors.border }]}><AppText variant="caption">{multiplier === 1 ? '1×' : `${multiplier}×`}</AppText></Pressable>)}</View>
            </View> : null}
          </View>
          <InlineInput label="Meal or food" value={mealName} onChangeText={setMealName} placeholder="Chicken rice bowl" />
          <View style={styles.twoColumns}>
            <InlineInput label="Calories" value={calories} onChangeText={setCalories} placeholder="650" numeric />
            <InlineInput label="Protein (g)" value={protein} onChangeText={setProtein} placeholder="45" numeric />
          </View>
          <View style={styles.twoColumns}>
            <InlineInput label="Carbs (g)" value={carbs} onChangeText={setCarbs} placeholder="70" numeric />
            <InlineInput label="Fats (g)" value={fats} onChangeText={setFats} placeholder="18" numeric />
          </View>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: saveAsShortcut }} accessibilityLabel="Save this meal as an offline quick add" onPress={() => setSaveAsShortcut((value) => !value)} style={styles.saveShortcutRow}>
            <View style={[styles.saveShortcutCheck, { borderColor: saveAsShortcut ? colors.primary : colors.border, backgroundColor: saveAsShortcut ? colors.primary : 'transparent' }]}>{saveAsShortcut ? <Ionicons name="checkmark" color={colors.primaryText} size={15} /> : null}</View>
            <View><AppText variant="heading">Save as my usual</AppText><AppText variant="caption" color={colors.textMuted}>Create an offline quick add with these final values.</AppText></View>
          </Pressable>
          <GradientButton label={saving ? 'Saving…' : 'Add to today'} disabled={saving} onPress={() => void saveMeal()} />
        </GlassCard>
      ) : null}

      <View style={styles.entryList}>
        {calorieEntries.map((item) => (
          <View key={item.id} style={[styles.entryRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.entryIcon, { backgroundColor: `${colors.primary}16` }]}>
              <Ionicons name="restaurant-outline" color={colors.primary} size={18} />
            </View>
            <View style={styles.entryCopy}>
              <AppText variant="heading" numberOfLines={1}>{item.name}</AppText>
              <AppText variant="caption" color={colors.textMuted}>{item.proteinG ? `${Math.round(item.proteinG)} g protein` : 'Calories logged'}</AppText>
            </View>
            <AppText variant="heading">{item.calories}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={`Toggle ${item.name} as a food shortcut`} onPress={() => void toggleFoodShortcut(item.id)} style={styles.rowAction}>
              <Ionicons name={item.isShortcut ? 'bookmark' : 'bookmark-outline'} color={item.isShortcut ? colors.primary : colors.textFaint} size={17} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} onPress={() => void removeCalorie(item.id)} style={styles.rowAction}>
              <Ionicons name="close" color={colors.textFaint} size={18} />
            </Pressable>
          </View>
        ))}
        {!calorieEntries.length ? <AppText color={colors.textMuted} style={styles.emptyCopy}>No food logged yet. Start with your next meal.</AppText> : null}
      </View>
      {foodShortcuts.length ? (
        <View style={styles.shortcutWrap}>
          <AppText variant="label" color={colors.textMuted} style={styles.shortcutLabel}>QUICK ADD</AppText>
          <View style={styles.shortcutList}>
            {foodShortcuts.map((item) => (
              <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Quick add ${item.name}`} onPress={() => void addCalorie({ name: item.name, calories: item.calories, proteinG: item.proteinG, carbsG: item.carbsG, fatsG: item.fatsG })} style={[styles.shortcut, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                <Ionicons name="add" size={14} color={colors.primary} /><AppText variant="caption">{item.name}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <GlassCard style={styles.waterCard}>
        <View style={styles.waterHeader}>
          <View style={[styles.waterIcon, { backgroundColor: `${colors.secondary}18` }]}>
            <Ionicons name="water" color={colors.secondary} size={24} />
          </View>
          <View style={styles.waterCopy}>
            <AppText variant="label" color={colors.secondary} style={styles.sectionEyebrow}>WATER TRACKER</AppText>
            <AppText variant="title" style={styles.waterMetric}>{(totals.waterMl / 1000).toFixed(1)}L</AppText>
            <AppText variant="caption" color={colors.textMuted}>of {(dailyTargets.waterMl / 1000).toFixed(1)}L daily goal</AppText>
          </View>
          {latestWaterEntry ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Undo last water entry" onPress={() => void removeWater(latestWaterEntry.id)} style={styles.undoWater}>
              <Ionicons name="arrow-undo" color={colors.textMuted} size={18} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.waterActions}>
          {[250, 500, 750].map((amount) => (
            <Pressable
              key={amount}
              accessibilityRole="button"
              accessibilityLabel={`Add ${amount} milliliters of water`}
              onPress={() => void logWater(amount)}
              style={({ pressed }) => [styles.waterAction, { borderColor: colors.border, backgroundColor: colors.backgroundAlt }, pressed && styles.pressed]}
            >
              <Ionicons name="add" color={colors.secondary} size={17} />
              <AppText variant="label" color={colors.secondary} style={styles.waterActionText}>{amount} ML</AppText>
            </Pressable>
          ))}
        </View>
      </GlassCard>

      <View style={styles.supplementHeader}>
        <View>
          <AppText variant="label" color={colors.primary} style={styles.sectionEyebrow}>SUPPLEMENT TRACKER</AppText>
          <AppText variant="title" style={styles.sectionTitle}>Today’s stack.</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add custom supplement"
          onPress={() => setShowSupplementForm((value) => !value)}
          style={[styles.outlineAdd, { borderColor: colors.border }]}
        >
          <Ionicons name={showSupplementForm ? 'close' : 'add'} color={colors.text} size={22} />
        </Pressable>
      </View>

      {showSupplementForm ? (
        <GlassCard style={styles.formCard}>
          <AppText variant="heading">Add to your stack</AppText>
          <InlineInput label="Supplement" value={supplementName} onChangeText={setSupplementName} placeholder="Electrolytes" />
          <InlineInput label="Serving note" value={dosage} onChangeText={setDosage} placeholder="1 scoop" />
          <GradientButton label="Add supplement" onPress={() => void saveSupplement()} />
        </GlassCard>
      ) : null}

      <View style={styles.supplementList}>
        {supplements.map((supplement) => {
          const taken = takenIds.has(supplement.id);
          return (
            <Pressable
              key={supplement.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: taken }}
              accessibilityLabel={`${supplement.name}, ${taken ? 'taken' : 'not taken'}`}
              onPress={() => void toggleSupplement(supplement.id)}
            >
              {({ pressed }) => (
                <GlassCard style={[styles.supplementRow, taken && { borderColor: `${colors.primary}66` }, pressed && styles.pressed]}>
                  <View style={[styles.check, { borderColor: taken ? colors.primary : colors.borderStrong, backgroundColor: taken ? colors.primary : 'transparent' }]}>
                    {taken ? <Ionicons name="checkmark" color={colors.primaryText} size={18} /> : null}
                  </View>
                  <View style={styles.supplementCopy}>
                    <AppText variant="heading" color={taken ? colors.text : colors.textMuted}>{supplement.name}</AppText>
                    <AppText variant="caption" color={colors.textFaint}>{supplement.dosage || 'No serving note'}</AppText>
                  </View>
                  {supplement.isCustom ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Archive ${supplement.name}`}
                      hitSlop={8}
                      onPress={(event) => {
                        event.stopPropagation();
                        void archiveCustomSupplement(supplement.id);
                      }}
                      style={styles.rowAction}
                    >
                      <Ionicons name="archive-outline" color={colors.textFaint} size={18} />
                    </Pressable>
                  ) : null}
                </GlassCard>
              )}
            </Pressable>
          );
        })}
      </View>
      <AppText variant="caption" color={colors.textFaint} style={styles.disclaimer}>Tracking only. Follow the serving guidance you already use or advice from a qualified professional.</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  headerCopy: { flex: 1 },
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  title: { marginTop: 8 },
  subtitle: { marginTop: 8, maxWidth: 350 },
  coachLink: { marginTop: 18, minHeight: 66, borderWidth: 1, borderRadius: 17, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 11 },
  coachCopy: { flex: 1, gap: 2 },
  targetButton: { width: 46, height: 46, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  targetEditor: { marginTop: 20, gap: 14 },
  formTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overviewCard: { marginTop: 24, padding: 20 },
  ringsRow: { flexDirection: 'row', justifyContent: 'space-evenly' },
  ringWrap: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  ringSvg: { position: 'absolute' },
  ringText: { alignItems: 'center', gap: 1 },
  overviewRule: { height: 1, marginVertical: 18 },
  overviewStats: { flexDirection: 'row' },
  macroGrid: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between' },
  overviewStat: { flex: 1, alignItems: 'center', gap: 2 },
  sectionHeader: { marginTop: 30, flexDirection: 'row', alignItems: 'center' },
  sectionEyebrow: { fontWeight: '700', letterSpacing: 1.3 },
  sectionTitle: { marginTop: 4 },
  addButton: { marginLeft: 'auto', width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 7, borderRadius: 4, marginTop: 14, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  disabled: { opacity: 0.5 },
  formCard: { marginTop: 14, gap: 14 },
  aiPanel: { borderWidth: 1, borderRadius: 15, padding: 12, gap: 9 },
  aiPanelTitle: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  aiInput: { minHeight: 72, borderWidth: 1, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 10, fontSize: 15, textAlignVertical: 'top' },
  aiActions: { flexDirection: 'row', gap: 7 },
  aiAction: { flex: 1, minHeight: 42, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  aiIconAction: { width: 42, minHeight: 42, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  estimateResult: { borderTopWidth: 1, paddingTop: 9, gap: 3 },
  photoPreviewRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  photoPreview: { width: 52, height: 52, borderRadius: 10 },
  photoPreviewCopy: { flex: 1 },
  removePhotoButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  ingredientRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  portionRow: { flexDirection: 'row', gap: 7, marginTop: 5 },
  portionButton: { flex: 1, minHeight: 34, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  saveShortcutRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  saveShortcutCheck: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  inputGroup: { flex: 1, gap: 5 },
  inputLabel: { fontWeight: '700', letterSpacing: 0.8 },
  input: { height: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 13, fontSize: 15 },
  twoColumns: { flexDirection: 'row', gap: 10 },
  threeColumns: { flexDirection: 'row', gap: 8 },
  entryList: { marginTop: 12 },
  entryRow: { minHeight: 66, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  entryIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryCopy: { flex: 1, minWidth: 0, marginLeft: 11, gap: 1 },
  rowAction: { width: 38, height: 40, alignItems: 'center', justifyContent: 'center' },
  emptyCopy: { paddingVertical: 22, textAlign: 'center' },
  shortcutWrap: { marginTop: 14 },
  shortcutLabel: { fontWeight: '700', letterSpacing: 1.1 },
  shortcutList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  shortcut: { minHeight: 34, borderRadius: 11, borderWidth: 1, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 },
  waterCard: { marginTop: 26, padding: 18 },
  waterHeader: { flexDirection: 'row', alignItems: 'center' },
  waterIcon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  waterCopy: { flex: 1, marginLeft: 13 },
  waterMetric: { marginTop: 2 },
  undoWater: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  waterActions: { flexDirection: 'row', gap: 8, marginTop: 17 },
  waterAction: { flex: 1, minHeight: 44, borderRadius: 13, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  waterActionText: { fontWeight: '700' },
  supplementHeader: { marginTop: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  outlineAdd: { width: 46, height: 46, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  supplementList: { marginTop: 14, gap: 9 },
  supplementRow: { minHeight: 72, padding: 14, borderRadius: 18, flexDirection: 'row', alignItems: 'center' },
  check: { width: 30, height: 30, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  supplementCopy: { flex: 1, marginLeft: 12, gap: 1 },
  pressed: { opacity: 0.65 },
  disclaimer: { marginTop: 16, textAlign: 'center', paddingHorizontal: 16 },
});
