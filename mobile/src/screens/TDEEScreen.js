import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import AnimatedNumber from '../components/AnimatedNumber';

const ACTIVITY_LEVELS = [
  { key: 'sedentary', label: 'Sedentary', multiplier: 1.2 },
  { key: 'light', label: 'Light', multiplier: 1.375 },
  { key: 'moderate', label: 'Moderate', multiplier: 1.55 },
  { key: 'active', label: 'Active', multiplier: 1.725 },
  { key: 'very_active', label: 'Very Active', multiplier: 1.9 },
];

const calculateBMR = (weight, height, age, gender) => {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === 'male' ? base + 5 : base - 161;
};

const calculateMacros = (calories, goal) => {
  const proteinRatio = 0.3;
  const fatRatio = 0.3;
  const carbRatio = 0.4;
  const protein = Math.round((calories * proteinRatio) / 4);
  const fat = Math.round((calories * fatRatio) / 9);
  const carbs = Math.round((calories * carbRatio) / 4);
  return { protein, carbs, fat };
};

const TDEEScreen = () => {
  const { user, updateUser } = useAuth();
  const { colors } = useTheme();

  const [gender, setGender] = useState(user?.gender || 'male');
  const [age, setAge] = useState(String(user?.age ?? ''));
  const [height, setHeight] = useState(String(user?.height ?? ''));
  const [weight, setWeight] = useState(String(user?.weight ?? ''));
  const [activityLevel, setActivityLevel] = useState(user?.activityLevel || 'moderate');
  const [calorieAdjustment, setCalorieAdjustment] = useState(String(user?.calorieAdjustment ?? '500'));
  const [results, setResults] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [saving, setSaving] = useState(false);

  const resultsSlideAnim = useRef(new Animated.Value(0)).current;
  const resultsOpacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user) {
      setGender(user.gender || 'male');
      setAge(String(user.age ?? ''));
      setHeight(String(user.height ?? ''));
      setWeight(String(user.weight ?? ''));
      setActivityLevel(user.activityLevel || 'moderate');
    }
  }, [user?.id]);

  const handleCalculate = () => {
    const ageNum = parseInt(age, 10);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (!ageNum || !heightNum || !weightNum) {
      Alert.alert('Missing Data', 'Please fill in age, height, and weight.');
      return;
    }
    if (ageNum < 10 || ageNum > 120) {
      Alert.alert('Invalid Age', 'Please enter a valid age (10-120).');
      return;
    }
    if (heightNum < 100 || heightNum > 250) {
      Alert.alert('Invalid Height', 'Please enter height in cm (100-250).');
      return;
    }
    if (weightNum < 30 || weightNum > 300) {
      Alert.alert('Invalid Weight', 'Please enter weight in kg (30-300).');
      return;
    }

    const activity = ACTIVITY_LEVELS.find((a) => a.key === activityLevel);
    const multiplier = activity?.multiplier ?? 1.55;

    const bmr = calculateBMR(weightNum, heightNum, ageNum, gender);
    const tdee = Math.round(bmr * multiplier);

    const adj = parseInt(calorieAdjustment, 10) || 500;
    const loseCal = tdee - adj;
    const maintainCal = tdee;
    const gainCal = tdee + adj;

    setResults({
      bmr,
      tdee,
      lose: { calories: loseCal, macros: calculateMacros(loseCal, 'lose') },
      maintain: { calories: maintainCal, macros: calculateMacros(maintainCal, 'maintain') },
      gain: { calories: gainCal, macros: calculateMacros(gainCal, 'gain') },
    });
    setSelectedGoal(null);

    resultsSlideAnim.setValue(0);
    resultsOpacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(resultsSlideAnim, {
        toValue: 1,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(resultsOpacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSetGoal = async (goalKey) => {
    setSelectedGoal(goalKey);
    if (!results) return;

    const goalData = results[goalKey];
    if (!goalData) return;

    setSaving(true);
    const adj = parseInt(calorieAdjustment, 10) || 500;
    const success = await updateUser({
      goal: goalKey,
      calorieAdjustment: adj,
    });
    setSaving(false);

    if (success) {
      Alert.alert('Goal Set', 'Your calorie and macro targets have been updated.');
    } else {
      Alert.alert('Error', 'Failed to update goal. Please try again.');
    }
  };

  const resultsTranslateY = resultsSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [80, 0],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.title, { color: colors.text }]}>TDEE Calculator</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Calculate your maintenance calories and set your goal
          </Text>

          {/* Gender Toggle */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>Gender</Text>
          <View style={styles.genderRow}>
            <TouchableOpacity
              style={[
                styles.genderBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                gender === 'male' && [styles.genderBtnActive, { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' }],
              ]}
              onPress={() => setGender('male')}
            >
              <Text style={[styles.genderText, { color: colors.text }, gender === 'male' && { color: COLORS.primary, ...FONTS.semiBold }]}>
                Male
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.genderBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                gender === 'female' && [styles.genderBtnActive, { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' }],
              ]}
              onPress={() => setGender('female')}
            >
              <Text style={[styles.genderText, { color: colors.text }, gender === 'female' && { color: COLORS.primary, ...FONTS.semiBold }]}>
                Female
              </Text>
            </TouchableOpacity>
          </View>

          {/* Age, Height, Weight */}
          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, styles.inputThird, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Age</Text>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="25"
                placeholderTextColor={colors.textTertiary}
                value={age}
                onChangeText={setAge}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputGroup, styles.inputThird, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Height (cm)</Text>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="175"
                placeholderTextColor={colors.textTertiary}
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputGroup, styles.inputThird, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Weight (kg)</Text>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="70"
                placeholderTextColor={colors.textTertiary}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Activity Level Chips */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>Activity Level</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.activityScroll}>
            {ACTIVITY_LEVELS.map((a) => (
              <TouchableOpacity
                key={a.key}
                style={[
                  styles.activityChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  activityLevel === a.key && [styles.activityChipActive, { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' }],
                ]}
                onPress={() => setActivityLevel(a.key)}
              >
                <Text
                  style={[
                    styles.activityChipText,
                    { color: colors.text },
                    activityLevel === a.key && { color: COLORS.primary, ...FONTS.semiBold },
                  ]}
                >
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.calculateBtn} onPress={handleCalculate} activeOpacity={0.8}>
            <Text style={styles.calculateBtnText}>Calculate</Text>
          </TouchableOpacity>

          {/* Results Section */}
          {results && (
            <Animated.View
              style={[
                styles.resultsSection,
                {
                  opacity: resultsOpacityAnim,
                  transform: [{ translateY: resultsTranslateY }],
                },
              ]}
            >
              {/* BMR Card */}
              <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.resultCardLabel, { color: colors.textSecondary }]}>BMR (Basal Metabolic Rate)</Text>
                <AnimatedNumber value={Math.round(results.bmr)} duration={800} style={[styles.resultCardValue, { color: colors.text }]} />
                <Text style={[styles.resultCardUnit, { color: colors.textTertiary }]}>cal/day</Text>
                <Text style={[styles.resultCardDesc, { color: colors.textTertiary }]}>
                  Calories burned at rest (Mifflin-St Jeor formula)
                </Text>
              </View>

              {/* TDEE Card */}
              <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.resultCardLabel, { color: colors.textSecondary }]}>TDEE (Maintenance)</Text>
                <AnimatedNumber value={results.tdee} duration={800} style={[styles.resultCardValue, { color: COLORS.primary }]} />
                <Text style={[styles.resultCardUnit, { color: colors.textTertiary }]}>cal/day</Text>
                <Text style={[styles.resultCardDesc, { color: colors.textTertiary }]}>
                  Daily calories to maintain current weight
                </Text>
              </View>

              {/* Custom Adjustment */}
              <View style={[styles.adjustmentRow, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: SIZES.radius, padding: SIZES.padding, marginBottom: SIZES.padding }]}>
                <Text style={[styles.adjustmentLabel, { color: colors.text, fontSize: SIZES.base, ...FONTS.semiBold, marginBottom: 4 }]}>
                  Calorie Adjustment
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TextInput
                    style={[styles.adjustmentInput, { color: colors.text, backgroundColor: colors.surfaceAlt, borderRadius: SIZES.radiusSm, paddingHorizontal: 12, paddingVertical: 8, fontSize: SIZES.base, flex: 1, textAlign: 'center' }]}
                    value={calorieAdjustment}
                    onChangeText={setCalorieAdjustment}
                    keyboardType="numeric"
                    placeholder="500"
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={{ color: colors.textSecondary, fontSize: SIZES.sm }}>cal/day</Text>
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.primary, borderRadius: SIZES.radiusSm, paddingHorizontal: 14, paddingVertical: 8 }}
                    onPress={handleCalculate}
                  >
                    <Text style={{ color: '#fff', fontSize: SIZES.sm, ...FONTS.medium }}>Recalculate</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ color: colors.textTertiary, fontSize: SIZES.xs, marginTop: 4 }}>
                  Set your own deficit/surplus (e.g. 100, 200, 300, 500)
                </Text>
              </View>

              {/* Goal Cards */}
              <View style={styles.goalCardsRow}>
                <TouchableOpacity
                  style={[
                    styles.goalCard,
                    { backgroundColor: colors.surface, borderColor: COLORS.error + '60' },
                    selectedGoal === 'lose' && { borderColor: COLORS.error, borderWidth: 3 },
                  ]}
                  onPress={() => setSelectedGoal('lose')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.goalCardLabel, { color: COLORS.error }]}>Lose</Text>
                  <Text style={[styles.goalCardValue, { color: colors.text }]}>{results.lose.calories}</Text>
                  <Text style={[styles.goalCardSub, { color: colors.textTertiary }]}>-{calorieAdjustment || 500}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.goalCard,
                    { backgroundColor: colors.surface, borderColor: COLORS.success + '60' },
                    selectedGoal === 'maintain' && { borderColor: COLORS.success, borderWidth: 3 },
                  ]}
                  onPress={() => setSelectedGoal('maintain')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.goalCardLabel, { color: COLORS.success }]}>Maintain</Text>
                  <Text style={[styles.goalCardValue, { color: colors.text }]}>{results.maintain.calories}</Text>
                  <Text style={[styles.goalCardSub, { color: colors.textTertiary }]}>TDEE</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.goalCard,
                    { backgroundColor: colors.surface, borderColor: COLORS.info + '60' },
                    selectedGoal === 'gain' && { borderColor: COLORS.info, borderWidth: 3 },
                  ]}
                  onPress={() => setSelectedGoal('gain')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.goalCardLabel, { color: COLORS.info }]}>Gain</Text>
                  <Text style={[styles.goalCardValue, { color: colors.text }]}>{results.gain.calories}</Text>
                  <Text style={[styles.goalCardSub, { color: colors.textTertiary }]}>+{calorieAdjustment || 500}</Text>
                </TouchableOpacity>
              </View>

              {/* Recommended Macros for Selected Goal */}
              {selectedGoal && results[selectedGoal] && (
                <View style={[styles.macrosCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.macrosLabel, { color: colors.textSecondary }]}>Recommended Macros</Text>
                  <View style={styles.macrosRow}>
                    <View style={[styles.macroItem, { borderLeftColor: COLORS.protein }]}>
                      <Text style={[styles.macroValue, { color: colors.text }]}>{results[selectedGoal].macros.protein}g</Text>
                      <Text style={[styles.macroLabel, { color: colors.textTertiary }]}>Protein</Text>
                    </View>
                    <View style={[styles.macroItem, { borderLeftColor: COLORS.carbs }]}>
                      <Text style={[styles.macroValue, { color: colors.text }]}>{results[selectedGoal].macros.carbs}g</Text>
                      <Text style={[styles.macroLabel, { color: colors.textTertiary }]}>Carbs</Text>
                    </View>
                    <View style={[styles.macroItem, { borderLeftColor: COLORS.fat }]}>
                      <Text style={[styles.macroValue, { color: colors.text }]}>{results[selectedGoal].macros.fat}g</Text>
                      <Text style={[styles.macroLabel, { color: colors.textTertiary }]}>Fat</Text>
                    </View>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.setGoalBtn, (!selectedGoal || saving) && styles.setGoalBtnDisabled]}
                onPress={() => selectedGoal && handleSetGoal(selectedGoal)}
                disabled={!selectedGoal || saving}
                activeOpacity={0.8}
              >
                <Text style={styles.setGoalBtnText}>
                  {saving ? 'Saving...' : selectedGoal ? 'Set as My Goal' : 'Select a goal above'}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
    paddingBottom: SIZES.paddingXl,
  },
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    marginBottom: SIZES.paddingLg,
    color: COLORS.textSecondary,
  },
  label: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 8,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SIZES.padding,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  genderBtnActive: {
    borderWidth: 2,
  },
  genderText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SIZES.padding,
  },
  inputGroup: {
    flex: 1,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    borderWidth: 1,
  },
  inputThird: {
    flex: 1,
  },
  inputLabel: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
    marginBottom: 4,
  },
  input: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    paddingVertical: 4,
  },
  activityScroll: {
    marginBottom: SIZES.padding,
  },
  activityChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1.5,
    marginRight: 8,
  },
  activityChipActive: {
    borderWidth: 2,
  },
  activityChipText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  calculateBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: 18,
    alignItems: 'center',
    marginBottom: SIZES.paddingLg,
  },
  calculateBtnText: {
    color: '#fff',
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  resultsSection: {
    marginTop: 8,
  },
  resultCard: {
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    marginBottom: SIZES.padding,
  },
  resultCardLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  resultCardValue: {
    fontSize: SIZES.xxxl,
    ...FONTS.bold,
  },
  resultCardUnit: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  resultCardDesc: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 4,
  },
  goalCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SIZES.padding,
  },
  goalCard: {
    flex: 1,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 2,
    alignItems: 'center',
  },
  goalCardLabel: {
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
    marginBottom: 4,
  },
  goalCardValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  goalCardSub: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  macrosCard: {
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    marginBottom: SIZES.padding,
  },
  macrosLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 12,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 16,
  },
  macroItem: {
    flex: 1,
    paddingLeft: 12,
    borderLeftWidth: 3,
  },
  macroValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  macroLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  setGoalBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radius,
    padding: 18,
    alignItems: 'center',
  },
  setGoalBtnDisabled: {
    opacity: 0.6,
  },
  setGoalBtnText: {
    color: '#fff',
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
});

export default TDEEScreen;
