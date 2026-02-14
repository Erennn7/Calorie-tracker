import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';

const RegisterScreen = ({ navigation }) => {
  const [step, setStep] = useState(1); // 2 steps: account then profile
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    height: '',
    weight: '',
    gender: 'male',
    activityLevel: 'moderate',
    goal: 'maintain',
    calorieAdjustment: '500',
  });
  const [isLoading, setIsLoading] = useState(false);
  const { register, error, clearError } = useAuth();
  const { colors } = useTheme();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    animateIn();
  }, [step]);

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, useNativeDriver: true }),
    ]).start();
  };

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleNext = () => {
    if (!form.name || !form.email || !form.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (form.password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setStep(2);
  };

  const handleRegister = async () => {
    if (!form.age || !form.height || !form.weight) {
      Alert.alert('Error', 'Please fill in your body metrics');
      return;
    }
    setIsLoading(true);
    clearError();
    const success = await register({
      ...form,
      age: parseInt(form.age),
      height: parseFloat(form.height),
      weight: parseFloat(form.weight),
      calorieAdjustment: parseInt(form.calorieAdjustment) || 500,
    });
    setIsLoading(false);
    if (!success) {
      Alert.alert('Registration Failed', error || 'Something went wrong');
    }
  };

  const GenderButton = ({ value, label }) => (
    <TouchableOpacity
      style={[
        styles.optionButton,
        { borderColor: colors.border, backgroundColor: colors.surface },
        form.gender === value && styles.optionButtonActive,
      ]}
      onPress={() => updateForm('gender', value)}
    >
      <Text style={[
        styles.optionText,
        { color: colors.textSecondary },
        form.gender === value && styles.optionTextActive,
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const GoalButton = ({ value, label, sub }) => (
    <TouchableOpacity
      style={[
        styles.goalButton,
        { borderColor: colors.border, backgroundColor: colors.surface },
        form.goal === value && styles.optionButtonActive,
      ]}
      onPress={() => updateForm('goal', value)}
    >
      <Text style={[
        styles.goalLabel,
        { color: colors.text },
        form.goal === value && styles.optionTextActive,
      ]}>
        {label}
      </Text>
      <Text style={[styles.goalSub, { color: colors.textTertiary }]}>{sub}</Text>
    </TouchableOpacity>
  );

  const ActivityButton = ({ value, label }) => (
    <TouchableOpacity
      style={[
        styles.activityButton,
        { borderColor: colors.border, backgroundColor: colors.surface },
        form.activityLevel === value && styles.optionButtonActive,
      ]}
      onPress={() => updateForm('activityLevel', value)}
    >
      <Text style={[
        styles.activityText,
        { color: colors.textSecondary },
        form.activityLevel === value && styles.optionTextActive,
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => step === 2 ? setStep(1) : navigation.goBack()} style={styles.backButton}>
          <Text style={[styles.backText, { color: COLORS.primary }]}>
            {step === 2 ? '< Back' : '< Sign In'}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.title, { color: colors.text }]}>
          {step === 1 ? 'Create Account' : 'Your Profile'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {step === 1 ? 'Start your fitness journey' : 'Help us personalize your experience'}
        </Text>

        <View style={styles.stepIndicator}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
        </View>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {step === 1 ? (
            <>
              <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Full Name</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="John Doe"
                  placeholderTextColor={colors.textTertiary}
                  value={form.name}
                  onChangeText={(v) => updateForm('name', v)}
                />
              </View>
              <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Email</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="your@email.com"
                  placeholderTextColor={colors.textTertiary}
                  value={form.email}
                  onChangeText={(v) => updateForm('email', v)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Password</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Min 6 characters"
                  placeholderTextColor={colors.textTertiary}
                  value={form.password}
                  onChangeText={(v) => updateForm('password', v)}
                  secureTextEntry
                />
              </View>
              <TouchableOpacity style={styles.primaryButton} onPress={handleNext} activeOpacity={0.8}>
                <Text style={styles.primaryButtonText}>Continue</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={[styles.sectionLabel, { color: colors.text }]}>Gender</Text>
              <View style={styles.optionRow}>
                <GenderButton value="male" label="Male" />
                <GenderButton value="female" label="Female" />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputContainer, styles.inputHalf, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Age</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="25"
                    placeholderTextColor={colors.textTertiary}
                    value={form.age}
                    onChangeText={(v) => updateForm('age', v)}
                    keyboardType="numeric"
                  />
                </View>
                <View style={[styles.inputContainer, styles.inputHalf, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Weight (kg)</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="70"
                    placeholderTextColor={colors.textTertiary}
                    value={form.weight}
                    onChangeText={(v) => updateForm('weight', v)}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Height (cm)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="175"
                  placeholderTextColor={colors.textTertiary}
                  value={form.height}
                  onChangeText={(v) => updateForm('height', v)}
                  keyboardType="numeric"
                />
              </View>

              <Text style={[styles.sectionLabel, { color: colors.text }]}>Activity Level</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.activityRow}>
                <ActivityButton value="sedentary" label="Sedentary" />
                <ActivityButton value="light" label="Light" />
                <ActivityButton value="moderate" label="Moderate" />
                <ActivityButton value="active" label="Active" />
                <ActivityButton value="very_active" label="Very Active" />
              </ScrollView>

              <Text style={[styles.sectionLabel, { color: colors.text }]}>Your Goal</Text>
              <GoalButton value="lose" label="Lose Weight" sub="Calorie deficit" />
              <GoalButton value="maintain" label="Maintain Weight" sub="Stay at TDEE" />
              <GoalButton value="gain" label="Gain Weight" sub="Calorie surplus" />

              {form.goal !== 'maintain' && (
                <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 8 }]}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    Daily {form.goal === 'lose' ? 'Deficit' : 'Surplus'} (cal)
                  </Text>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="e.g. 200, 300, 500"
                    placeholderTextColor={colors.textTertiary}
                    value={form.calorieAdjustment}
                    onChangeText={(v) => updateForm('calorieAdjustment', v)}
                    keyboardType="numeric"
                  />
                  <Text style={[{ fontSize: SIZES.xs, color: colors.textTertiary, marginTop: 4 }]}>
                    Your TDEE will be {form.goal === 'lose' ? 'reduced' : 'increased'} by this amount
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryButton, isLoading && { opacity: 0.7 }]}
                onPress={handleRegister}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryButtonText}>Create Account</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: SIZES.paddingLg, paddingTop: 60 },
  backButton: { marginBottom: 16 },
  backText: { fontSize: SIZES.base, ...FONTS.medium },
  title: { fontSize: SIZES.xxl, ...FONTS.bold, marginBottom: 4 },
  subtitle: { fontSize: SIZES.base, ...FONTS.regular, marginBottom: 24 },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#CBD5E1' },
  stepDotActive: { backgroundColor: COLORS.primary, width: 12, height: 12, borderRadius: 6 },
  stepLine: { flex: 1, height: 2, backgroundColor: '#CBD5E1', marginHorizontal: 8 },
  stepLineActive: { backgroundColor: COLORS.primary },
  inputContainer: { borderRadius: SIZES.radius, padding: SIZES.padding, marginBottom: 16, borderWidth: 1 },
  inputLabel: { fontSize: SIZES.sm, ...FONTS.medium, marginBottom: 4 },
  input: { fontSize: SIZES.base, ...FONTS.regular, paddingVertical: 4 },
  inputHalf: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  sectionLabel: { fontSize: SIZES.lg, ...FONTS.semiBold, marginBottom: 12, marginTop: 8 },
  optionRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  optionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  optionButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '15',
  },
  optionText: { fontSize: SIZES.base, ...FONTS.medium },
  optionTextActive: { color: COLORS.primary, ...FONTS.semiBold },
  goalButton: {
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  goalLabel: { fontSize: SIZES.base, ...FONTS.semiBold },
  goalSub: { fontSize: SIZES.sm, marginTop: 2 },
  activityRow: { marginBottom: 16 },
  activityButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1.5,
    marginRight: 8,
  },
  activityText: { fontSize: SIZES.sm, ...FONTS.medium },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: 18,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: SIZES.lg, ...FONTS.semiBold },
});

export default RegisterScreen;
