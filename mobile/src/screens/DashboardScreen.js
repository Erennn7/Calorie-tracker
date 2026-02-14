import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Animated,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import {
  formatDate,
  formatDateDisplay,
  getGreeting,
  getMotivationalMessage,
  calculateProgress,
} from '../utils/helpers';
import CircularProgress from '../components/CircularProgress';
import MacroBar from '../components/MacroBar';
import StatCard from '../components/StatCard';
import AnimatedNumber from '../components/AnimatedNumber';

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fadeAnims] = useState(() =>
    [0, 1, 2, 3, 4, 5].map(() => new Animated.Value(0))
  );

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await dashboardAPI.get(formatDate(selectedDate));
      setDashboardData(res.data);
    } catch (err) {
      setDashboardData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchDashboard();
    }, [fetchDashboard])
  );

  const isFirstMount = React.useRef(true);
  React.useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setLoading(true);
    fetchDashboard();
  }, [selectedDate, fetchDashboard]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboard();
  }, [fetchDashboard]);

  const goToPrevDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
    setLoading(true);
  };

  const goToNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    next.setHours(0, 0, 0, 0);
    if (next <= today) {
      setSelectedDate(next);
      setLoading(true);
    }
  };

  const canGoNext = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sel = new Date(selectedDate);
    sel.setHours(0, 0, 0, 0);
    return sel < today;
  };

  // Staggered fade-in animations
  React.useEffect(() => {
    if (!loading && dashboardData) {
      const animations = fadeAnims.map((anim, i) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: i * 80,
          useNativeDriver: true,
        })
      );
      Animated.stagger(80, animations).start();
    } else {
      fadeAnims.forEach((anim) => anim.setValue(0));
    }
  }, [loading, dashboardData]);

  const data = dashboardData;
  const calories = data?.calories ?? {};
  const macros = data?.macros ?? {};
  const water = data?.water ?? {};
  const streak = typeof data?.streak === 'object' ? data?.streak?.current ?? 0 : (data?.streak ?? 0);

  const consumed = calories.consumed ?? 0;
  const target = calories.target ?? 2000;
  const remaining = calories.remaining ?? target;
  const burned = calories.burned ?? 0;
  const net = calories.net ?? 0;
  const waterConsumed = water.consumed ?? 0;

  const progressPercent = calculateProgress(consumed, target);
  const ringProgress = Math.min(progressPercent, 100);
  const rawPercent = target > 0 ? (consumed / target) * 100 : 0;

  // Macro targets (derived from calorie target: 30% protein, 40% carbs, 30% fat)
  const proteinTarget = Math.round((target * 0.3) / 4);
  const carbsTarget = Math.round((target * 0.4) / 4);
  const fatTarget = Math.round((target * 0.3) / 9);

  const userName = user?.name?.split(' ')[0] || 'there';

  if (loading && !dashboardData) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary || COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary || COLORS.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>
            {getGreeting()}
          </Text>
          <View style={styles.nameRow}>
            <Text style={[styles.userName, { color: colors.text }]}>{userName}</Text>
            {streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakEmoji}>🔥</Text>
                <Text style={[styles.streakText, { color: colors.text }]}>
                  {streak}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Date navigation */}
      <View style={styles.dateNav}>
        <Animated.View style={{ opacity: fadeAnims[0] }}>
          <Text
            style={[styles.dateNavArrow, { color: colors.textSecondary }]}
            onPress={goToPrevDay}
          >
            ←
          </Text>
        </Animated.View>
        <Text style={[styles.dateText, { color: colors.text }]}>
          {formatDateDisplay(selectedDate)}
        </Text>
        <Animated.View style={{ opacity: fadeAnims[0] }}>
          <Text
            style={[
              styles.dateNavArrow,
              { color: canGoNext() ? colors.textSecondary : colors.textTertiary },
            ]}
            onPress={canGoNext() ? goToNextDay : undefined}
          >
            →
          </Text>
        </Animated.View>
      </View>

      {/* Circular progress ring */}
      <Animated.View style={[styles.ringSection, { opacity: fadeAnims[1] }]}>
        <CircularProgress
          size={200}
          strokeWidth={14}
          progress={ringProgress}
          color={COLORS.caloriesIn}
          bgColor={colors.surfaceAlt}
        >
          <AnimatedNumber
            value={consumed}
            duration={800}
            style={[styles.ringNumber, { color: colors.text }]}
          />
        </CircularProgress>
        <Text style={[styles.remainingText, { color: colors.textSecondary }]}>
          {remaining >= 0
            ? `${Math.abs(Math.round(remaining))} remaining`
            : `${Math.abs(Math.round(remaining))} over`}
        </Text>
      </Animated.View>

      {/* Macro bars */}
      <Animated.View style={[styles.section, { opacity: fadeAnims[2] }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Macros</Text>
        <View style={[styles.macrosCard, { backgroundColor: colors.surface }]}>
          <MacroBar
            label="Protein"
            current={Math.round(macros.protein ?? 0)}
            target={proteinTarget}
            color={COLORS.protein}
          />
          <MacroBar
            label="Carbs"
            current={Math.round(macros.carbs ?? 0)}
            target={carbsTarget}
            color={COLORS.carbs}
          />
          <MacroBar
            label="Fat"
            current={Math.round(macros.fat ?? 0)}
            target={fatTarget}
            color={COLORS.fat}
          />
        </View>
      </Animated.View>

      {/* Quick stats */}
      <Animated.View style={[styles.statsRow, { opacity: fadeAnims[3] }]}>
        <StatCard
          label="Calories Burned"
          value={Math.round(burned)}
          color={COLORS.caloriesOut}
          backgroundColor={colors.surface}
          textColor={colors.text}
        />
        <StatCard
          label="Water Intake"
          value={`${Math.round(waterConsumed)}ml`}
          color={COLORS.water}
          backgroundColor={colors.surface}
          textColor={colors.text}
        />
        <StatCard
          label="Net Calories"
          value={Math.round(net)}
          color={COLORS.caloriesIn}
          backgroundColor={colors.surface}
          textColor={colors.text}
        />
      </Animated.View>

      {/* Quick Actions */}
      <Animated.View style={[styles.quickActions, { opacity: fadeAnims[4] }]}>  
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('Weight')}
          >
            <Text style={styles.actionIcon}>{'⚖️'}</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>Weight</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('Roadmaps')}
          >
            <Text style={styles.actionIcon}>{'🗺️'}</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>Roadmaps</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('TDEE')}
          >
            <Text style={styles.actionIcon}>{'🔢'}</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>TDEE</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('Achievements')}
          >
            <Text style={styles.actionIcon}>{'🏆'}</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>Badges</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Motivational message */}
      <Animated.View style={[styles.motivationSection, { opacity: fadeAnims[4] }]}>
        <Text style={[styles.motivationText, { color: colors.textSecondary }]}>
          {getMotivationalMessage(rawPercent)}
        </Text>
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
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    marginBottom: SIZES.padding,
  },
  greeting: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginBottom: 2,
  },
  userName: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
  },
  streakEmoji: {
    fontSize: SIZES.sm,
    marginRight: 4,
  },
  streakText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingSm,
  },
  dateNavArrow: {
    fontSize: SIZES.xl,
    padding: SIZES.paddingSm,
    ...FONTS.medium,
  },
  dateText: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  ringSection: {
    alignItems: 'center',
    marginBottom: SIZES.paddingLg,
  },
  ringNumber: {
    fontSize: SIZES.title,
    ...FONTS.extraBold,
  },
  remainingText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
    marginTop: SIZES.padding,
  },
  section: {
    marginBottom: SIZES.paddingLg,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: SIZES.padding,
  },
  macrosCard: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SIZES.padding,
    marginBottom: SIZES.paddingLg,
  },
  quickActions: {
    marginBottom: SIZES.padding,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SIZES.padding,
    borderRadius: SIZES.radius,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
  },
  motivationSection: {
    alignItems: 'center',
    paddingVertical: SIZES.padding,
    marginBottom: SIZES.paddingLg,
  },
  motivationText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
    fontStyle: 'italic',
  },
});

export default DashboardScreen;
