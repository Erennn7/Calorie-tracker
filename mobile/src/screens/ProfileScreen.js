import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';

const ProfileScreen = ({ navigation }) => {
  const { user, updateUser, logout } = useAuth();
  const { isDark, toggleTheme, colors } = useTheme();

  const [age, setAge] = useState(String(user?.age ?? ''));
  const [height, setHeight] = useState(String(user?.height ?? ''));
  const [weight, setWeight] = useState(String(user?.weight ?? ''));
  const [gender, setGender] = useState(user?.gender || 'male');
  const [dailyWaterTarget, setDailyWaterTarget] = useState(String(user?.dailyWaterTarget ?? 2500));
  const [goal, setGoal] = useState(user?.goal || 'maintain');
  const [calorieAdjustment, setCalorieAdjustment] = useState(String(user?.calorieAdjustment ?? 500));
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notificationsEnabled ?? true);
  const [saving, setSaving] = useState(false);

  const sectionAnims = useRef([0, 1, 2, 3, 4, 5].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (user) {
      setAge(String(user.age ?? ''));
      setHeight(String(user.height ?? ''));
      setWeight(String(user.weight ?? ''));
      setGender(user.gender || 'male');
      setDailyWaterTarget(String(user.dailyWaterTarget ?? 2500));
      setGoal(user.goal || 'maintain');
      setCalorieAdjustment(String(user.calorieAdjustment ?? 500));
      setNotificationsEnabled(user.notificationsEnabled ?? true);
    }
  }, [user?.id]);

  useEffect(() => {
    const animations = sectionAnims.map((anim, i) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay: i * 80,
        useNativeDriver: true,
      })
    );
    Animated.stagger(80, animations).start();
  }, []);

  const handleUpdateMetrics = async () => {
    const ageNum = parseInt(age, 10);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (!ageNum || !heightNum || !weightNum) {
      Alert.alert('Missing Data', 'Please fill in age, height, and weight.');
      return;
    }
    setSaving(true);
    const success = await updateUser({ age: ageNum, height: heightNum, weight: weightNum, gender });
    setSaving(false);
    if (success) Alert.alert('Success', 'Metrics updated!');
  };

  const handleUpdateGoals = async () => {
    const waterNum = parseInt(dailyWaterTarget, 10);
    const adjNum = parseInt(calorieAdjustment, 10);
    if (!waterNum || waterNum < 500) {
      Alert.alert('Invalid', 'Water target must be at least 500ml.');
      return;
    }
    if (goal !== 'maintain' && (!adjNum || adjNum < 0)) {
      Alert.alert('Invalid', 'Please enter a valid calorie adjustment.');
      return;
    }
    setSaving(true);
    const success = await updateUser({
      goal,
      calorieAdjustment: adjNum || 500,
      dailyWaterTarget: waterNum,
    });
    setSaving(false);
    if (success) Alert.alert('Success', 'Goals updated! Your calorie target has been recalculated.');
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '—';

  const streak = user?.streak ?? {};
  const daysTracked = user?.daysTracked ?? streak?.longest ?? 0;
  const currentStreak = streak?.current ?? 0;
  const longestStreak = streak?.longest ?? 0;

  const dailyCalorieTarget = user?.dailyCalorieTarget ?? 2000;

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  const SettingsRow = ({ label, value, onPress, showChevron = true, rightElement }) => (
    <TouchableOpacity
      style={[styles.settingsRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress && !rightElement}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Text style={[styles.settingsLabel, { color: colors.text }]}>{label}</Text>
      {rightElement || (
        <>
          <Text style={[styles.settingsValue, { color: colors.textSecondary }]}>{value}</Text>
          {showChevron && onPress && (
            <Text style={[styles.chevron, { color: colors.textTertiary }]}>›</Text>
          )}
        </>
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile header */}
      <View style={styles.profileHeader}>
        <View style={[styles.avatarCircle, { backgroundColor: COLORS.primary }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>{user?.name || 'User'}</Text>
        <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user?.email || ''}</Text>
        <Text style={[styles.memberSince, { color: colors.textTertiary }]}>
          Member since {memberSince}
        </Text>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { backgroundColor: colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{daysTracked}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Days tracked</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>
            🔥 {currentStreak}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Current streak</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{longestStreak}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Longest streak</Text>
        </View>
      </View>

      {/* Body Metrics */}
      <Animated.View style={[styles.sectionCard, { backgroundColor: colors.surface, opacity: sectionAnims[0] }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Body Metrics</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Age</Text>
            <TextInput
              style={[styles.metricInput, { color: colors.text, borderColor: colors.border }]}
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              placeholder="—"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Height (cm)</Text>
            <TextInput
              style={[styles.metricInput, { color: colors.text, borderColor: colors.border }]}
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
              placeholder="—"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Weight (kg)</Text>
            <TextInput
              style={[styles.metricInput, { color: colors.text, borderColor: colors.border }]}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="—"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Gender</Text>
            <View style={styles.genderRow}>
              <TouchableOpacity
                style={[
                  styles.genderBtn,
                  { borderColor: colors.border },
                  gender === 'male' && [styles.genderBtnActive, { borderColor: COLORS.primary }],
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
                  { borderColor: colors.border },
                  gender === 'female' && [styles.genderBtnActive, { borderColor: COLORS.primary }],
                ]}
                onPress={() => setGender('female')}
              >
                <Text style={[styles.genderText, { color: colors.text }, gender === 'female' && { color: COLORS.primary, ...FONTS.semiBold }]}>
                  Female
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: COLORS.primary }]}
          onPress={handleUpdateMetrics}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryButtonText}>Update Metrics</Text>
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* Goals */}
      <Animated.View style={[styles.sectionCard, { backgroundColor: colors.surface, opacity: sectionAnims[1] }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Goals</Text>
        <View style={styles.goalChips}>
          {['lose', 'maintain', 'gain'].map((g) => (
            <TouchableOpacity
              key={g}
              style={[
                styles.goalChip,
                { borderColor: colors.border },
                goal === g && [styles.goalChipActive, { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' }],
              ]}
              onPress={() => setGoal(g)}
            >
              <Text style={[styles.goalChipText, { color: colors.text }, goal === g && { color: COLORS.primary, ...FONTS.semiBold }]}>
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {goal !== 'maintain' && (
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Daily {goal === 'lose' ? 'deficit' : 'surplus'} (cal)
            </Text>
            <TextInput
              style={[styles.metricInput, { color: colors.text, borderColor: colors.border }]}
              value={calorieAdjustment}
              onChangeText={setCalorieAdjustment}
              keyboardType="number-pad"
              placeholder="500"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
        )}

        <View style={[styles.settingsRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.settingsLabel, { color: colors.text }]}>Current daily target</Text>
          <Text style={[styles.settingsValue, { color: COLORS.primary, ...FONTS.semiBold }]}>{dailyCalorieTarget} kcal</Text>
        </View>
        <Text style={{ color: colors.textTertiary, fontSize: SIZES.xs, marginBottom: SIZES.padding, marginTop: -4 }}>
          Change your goal or deficit above and tap "Update Goals" to recalculate
        </Text>
        <View style={styles.metricRow}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Daily water target (ml)</Text>
          <TextInput
            style={[styles.metricInput, { color: colors.text, borderColor: colors.border }]}
            value={dailyWaterTarget}
            onChangeText={setDailyWaterTarget}
            keyboardType="number-pad"
            placeholder="2500"
            placeholderTextColor={colors.textTertiary}
          />
        </View>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: COLORS.primary }]}
          onPress={handleUpdateGoals}
          disabled={saving}
        >
          <Text style={styles.primaryButtonText}>Update Goals</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Preferences */}
      <Animated.View style={[styles.sectionCard, { backgroundColor: colors.surface, opacity: sectionAnims[2] }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences</Text>
        <View style={[styles.settingsRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.settingsLabel, { color: colors.text }]}>Dark Mode</Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.border, true: COLORS.primary + '80' }}
            thumbColor={isDark ? COLORS.primary : colors.surfaceAlt}
          />
        </View>
        <View style={[styles.settingsRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.settingsLabel, { color: colors.text }]}>Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={(v) => {
              setNotificationsEnabled(v);
              updateUser({ notificationsEnabled: v });
            }}
            trackColor={{ false: colors.border, true: COLORS.primary + '80' }}
            thumbColor={notificationsEnabled ? COLORS.primary : colors.surfaceAlt}
          />
        </View>
      </Animated.View>

      {/* Account */}
      <Animated.View style={[styles.sectionCard, { backgroundColor: colors.surface, opacity: sectionAnims[3] }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
        <SettingsRow
          label="Achievements"
          value=""
          onPress={() => navigation.navigate('Achievements')}
          showChevron
        />
        <SettingsRow
          label="TDEE Calculator"
          value=""
          onPress={() => navigation.navigate('TDEE')}
          showChevron
        />
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: COLORS.error }]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SIZES.padding,
    paddingBottom: SIZES.paddingXl * 2,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: SIZES.paddingLg,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.padding,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarText: {
    fontSize: SIZES.xxxl,
    color: '#FFFFFF',
    ...FONTS.extraBold,
  },
  userName: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    marginBottom: 4,
    color: COLORS.textSecondary,
  },
  memberSince: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.paddingLg,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  statDivider: {
    width: 1,
    height: 32,
    borderRadius: 1,
  },
  sectionCard: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.paddingLg,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: SIZES.padding,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.padding,
    borderBottomWidth: 1,
  },
  settingsLabel: {
    flex: 1,
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  settingsValue: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    marginRight: 8,
  },
  chevron: {
    fontSize: SIZES.xl,
    ...FONTS.medium,
  },
  metricsGrid: {
    marginBottom: SIZES.padding,
  },
  metricRow: {
    marginBottom: SIZES.padding,
  },
  metricLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  metricInput: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    padding: SIZES.paddingSm,
  },
  genderRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    alignItems: 'center',
  },
  genderBtnActive: {
    borderWidth: 2,
  },
  genderText: {
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  goalChips: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginBottom: SIZES.padding,
  },
  goalChip: {
    flex: 1,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    alignItems: 'center',
  },
  goalChipActive: {
    borderWidth: 2,
  },
  goalChipText: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  primaryButton: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    marginTop: SIZES.paddingSm,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  logoutButton: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    marginTop: SIZES.padding,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default ProfileScreen;
