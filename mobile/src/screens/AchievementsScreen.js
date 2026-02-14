import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';

const { width } = Dimensions.get('window');
const CARD_GAP = 12;
const CARD_WIDTH = (width - SIZES.padding * 2 - CARD_GAP) / 2;

const ACHIEVEMENTS = [
  { id: 'first_log', name: 'First Step', description: 'Log your first meal', icon: '🍽️' },
  { id: 'streak_3', name: 'Three in a Row', description: '3-day logging streak', icon: '🔥' },
  { id: 'streak_7', name: 'Week Warrior', description: '7-day logging streak', icon: '⚡' },
  { id: 'streak_30', name: 'Monthly Master', description: '30-day logging streak', icon: '🏆' },
  { id: 'meals_10', name: 'Getting Started', description: 'Log 10 meals', icon: '📝' },
  { id: 'meals_50', name: 'Dedicated Logger', description: 'Log 50 meals', icon: '📊' },
  { id: 'meals_100', name: 'Century Club', description: 'Log 100 meals', icon: '💯' },
  { id: 'water_goal', name: 'Hydration Hero', description: 'Hit water goal 5 days', icon: '💧' },
  { id: 'macro_master', name: 'Macro Master', description: 'Hit all macro goals in a day', icon: '🎯' },
  { id: 'exercise_10', name: 'Active Life', description: 'Log 10 workouts', icon: '💪' },
  { id: 'weight_log', name: 'Scale Stepper', description: 'Log weight 10 times', icon: '⚖️' },
  { id: 'calorie_goal_7', name: 'On Target', description: 'Hit calorie goal 7 days in a row', icon: '🎪' },
];

const AchievementsScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [celebratingId, setCelebratingId] = useState(null);

  const cardAnims = useRef(ACHIEVEMENTS.map(() => new Animated.Value(0))).current;
  const glowAnims = useRef({}).current;
  const scaleAnims = useRef({}).current;

  const unlockedNames = (user?.achievements ?? []).map((a) => a.name);
  const isUnlocked = (name) => unlockedNames.includes(name);
  const getUnlockDate = (name) => {
    const a = (user?.achievements ?? []).find((x) => x.name === name);
    return a?.unlockedAt ? new Date(a.unlockedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
  };

  const unlockedCount = ACHIEVEMENTS.filter((a) => isUnlocked(a.name)).length;
  const totalCount = ACHIEVEMENTS.length;

  useEffect(() => {
    const animations = cardAnims.map((anim, i) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay: i * 60,
        useNativeDriver: true,
      })
    );
    Animated.stagger(60, animations).start();
  }, []);

  const getGlowAnim = (id) => {
    if (!glowAnims[id]) glowAnims[id] = new Animated.Value(1);
    return glowAnims[id];
  };

  const getScaleAnim = (id) => {
    if (!scaleAnims[id]) scaleAnims[id] = new Animated.Value(1);
    return scaleAnims[id];
  };

  const handleCardPress = (achievement) => {
    if (!isUnlocked(achievement.name)) return;

    const scaleAnim = getScaleAnim(achievement.id);
    setCelebratingId(achievement.id);

    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1.15,
        tension: 200,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 150,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start(() => setCelebratingId(null));
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>Achievements</Text>

      {/* Progress summary */}
      <View style={[styles.progressCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.progressText, { color: colors.text }]}>
          {unlockedCount} of {totalCount} unlocked
        </Text>
        <View style={[styles.progressBarBg, { backgroundColor: colors.surfaceAlt }]}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                backgroundColor: COLORS.primary,
                width: `${(unlockedCount / totalCount) * 100}%`,
              },
            ]}
          />
        </View>
      </View>

      {/* Achievement grid */}
      <View style={styles.grid}>
        {ACHIEVEMENTS.map((achievement, index) => {
          const unlocked = isUnlocked(achievement.name);
          const unlockDate = getUnlockDate(achievement.name);
          const scaleAnim = getScaleAnim(achievement.id);

          return (
            <Animated.View
              key={achievement.id}
              style={[
                styles.cardWrapper,
                {
                  opacity: cardAnims[index],
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.card,
                  {
                    backgroundColor: unlocked ? colors.surface : colors.surfaceAlt,
                    borderColor: unlocked ? COLORS.primary + '40' : colors.border,
                  },
                  unlocked && styles.cardGlow,
                ]}
                onPress={() => handleCardPress(achievement)}
                activeOpacity={unlocked ? 0.8 : 1}
              >
                <View style={[styles.iconContainer, unlocked ? { backgroundColor: COLORS.primary + '15' } : { backgroundColor: colors.border + '40' }]}>
                  <Text style={[styles.icon, !unlocked && styles.iconLocked]}>{achievement.icon}</Text>
                  {!unlocked && (
                    <View style={[styles.lockOverlay, { backgroundColor: colors.surfaceAlt + 'CC' }]}>
                      <Text style={styles.lockIcon}>🔒</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.cardName, { color: colors.text }, !unlocked && { color: colors.textTertiary }]} numberOfLines={1}>
                  {achievement.name}
                </Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }, !unlocked && { color: colors.textTertiary }]} numberOfLines={2}>
                  {achievement.description}
                </Text>
                {unlocked && unlockDate && (
                  <Text style={[styles.unlockDate, { color: COLORS.accent }]}>
                    ✓ {unlockDate}
                  </Text>
                )}
                {!unlocked && (
                  <Text style={[styles.progressHint, { color: colors.textTertiary }]}>
                    Keep going!
                  </Text>
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </View>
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
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: SIZES.paddingLg,
  },
  progressCard: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.paddingLg,
  },
  progressText: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: SIZES.paddingSm,
  },
  progressBarBg: {
    height: 8,
    borderRadius: SIZES.radiusFull,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: SIZES.radiusFull,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CARD_GAP,
  },
  cardWrapper: {
    width: CARD_WIDTH,
  },
  card: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    borderWidth: 1,
    minHeight: 160,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.paddingSm,
    overflow: 'hidden',
  },
  icon: {
    fontSize: 32,
  },
  iconLocked: {
    opacity: 0.6,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIcon: {
    fontSize: 20,
  },
  cardName: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginBottom: 4,
  },
  unlockDate: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
  },
  progressHint: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  cardGlow: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default AchievementsScreen;
