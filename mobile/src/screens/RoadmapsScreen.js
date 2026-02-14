import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';

const STORAGE_KEY = '@arise_active_roadmap';

// Pre-built roadmap definitions
const ROADMAPS = [
  {
    id: 'fat-loss',
    title: 'Fat Loss Journey',
    goal: 'Lose 5kg in 3 months',
    duration: 12,
    color: '#EF4444',
    description: 'Structured calorie deficit with progressive training. Build sustainable habits.',
    phases: [
      { weeks: [1, 2], title: 'Focus on tracking', calorie: '-300', tips: ['Log every meal', 'Establish baseline', 'Stay consistent'] },
      { weeks: [3, 4], title: 'Add 3x cardio/week', calorie: '-400', tips: ['Walking, cycling, or swimming', 'Keep deficit manageable', 'Prioritize sleep'] },
      { weeks: [5, 6], title: 'Increase protein to 1.8g/kg', calorie: '-500', tips: ['Preserve muscle mass', 'Feel fuller longer', 'Support recovery'] },
      { weeks: [7, 8], title: 'Add strength training 2x/week', calorie: '-500', tips: ['Compound movements', 'Progressive overload', 'Rest between sets'] },
      { weeks: [9, 10], title: 'Refeed day once a week', calorie: '-500', tips: ['One higher-calorie day', 'Replenish glycogen', 'Mental break'] },
      { weeks: [11, 12], title: 'Transition to maintenance', calorie: '-400', tips: ['Gradual calorie increase', 'Assess results', 'Set new goals'] },
    ],
  },
  {
    id: 'muscle-builder',
    title: 'Muscle Builder',
    goal: 'Build lean muscle mass',
    duration: 12,
    color: '#3B82F6',
    description: 'Calorie surplus with progressive overload. Maximize gains safely.',
    phases: [
      { weeks: [1, 2], title: 'Find your starting strength', calorie: '+200', tips: ['Test your 1RM', 'Learn form', 'Establish routine'] },
      { weeks: [3, 4], title: 'Progressive overload', calorie: '+300', tips: ['Add weight or reps weekly', 'Track every workout', 'Rest adequately'] },
      { weeks: [5, 6], title: 'Protein 2g/kg body weight', calorie: '+400', tips: ['Prioritize protein', 'Spread intake', 'Post-workout nutrition'] },
      { weeks: [7, 8], title: 'Split training 4x/week', calorie: '+400', tips: ['Push/Pull/Legs split', 'Volume increase', 'Recovery protocols'] },
      { weeks: [9, 10], title: 'Deload week 9, push week 10', calorie: '+300', tips: ['Reduce volume week 9', 'Peak performance week 10', 'Listen to body'] },
      { weeks: [11, 12], title: 'Assess gains, set new targets', calorie: '+200', tips: ['Measure progress', 'Adjust calories', 'Plan next phase'] },
    ],
  },
  {
    id: 'healthy-maintenance',
    title: 'Healthy Maintenance',
    goal: 'Maintain current weight and build habits',
    duration: 8,
    color: '#10B981',
    description: 'Establish baseline, hit macros, and build lasting healthy habits.',
    phases: [
      { weeks: [1, 2], title: 'Track everything, establish baseline', calorie: 'Maintenance', tips: ['Log all meals', 'Find your TDEE', 'Identify patterns'] },
      { weeks: [3, 4], title: 'Hit macro targets consistently', calorie: 'Maintenance', tips: ['30% protein, 40% carbs, 30% fat', 'Meal prep', 'Stay flexible'] },
      { weeks: [5, 6], title: '10k steps daily, meal prep', calorie: 'Maintenance', tips: ['Walk more', 'Batch cook', 'Reduce decision fatigue'] },
      { weeks: [7, 8], title: 'Intuitive eating practice, maintain habits', calorie: 'Maintenance', tips: ['Trust your body', 'Keep logging', 'Celebrate consistency'] },
    ],
  },
];

const getCurrentWeek = (startDate) => {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = now - start;
  const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
  return Math.max(1, diffWeeks + 1);
};

const getPhaseForWeek = (phases, week) => {
  return phases.findIndex((p) => week >= p.weeks[0] && week <= p.weeks[1]);
};

const CONFETTI_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];
const CONFETTI_COUNT = 24;

const ConfettiOverlay = ({ visible }) => {
  const particles = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      anim: new Animated.Value(0),
      left: Math.random() * 100,
      size: 6 + Math.random() * 8,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      delay: Math.random() * 400,
      duration: 1500 + Math.random() * 1000,
    }))
  ).current;

  useEffect(() => {
    particles.forEach((p) => {
      p.anim.setValue(0);
      Animated.timing(p.anim, {
        toValue: 1,
        duration: p.duration,
        delay: p.delay,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: visible,
          pointerEvents: 'none',
          zIndex: 100,
        },
      ]}
    >
      {particles.map((p, i) => {
        const translateY = p.anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 400],
        });
        const opacity = p.anim.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: [1, 1, 0],
        });
        const rotate = p.anim.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '720deg'],
        });
        return (
          <Animated.View
            key={i}
            style={[
              {
                position: 'absolute',
                left: `${p.left}%`,
                top: -20,
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                backgroundColor: p.color,
                transform: [{ translateY }, { rotate }],
                opacity,
              },
            ]}
          />
        );
      })}
    </Animated.View>
  );
};

const RoadmapsScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const cardAnims = useRef(ROADMAPS.map(() => new Animated.Value(0))).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const confettiVisible = useRef(new Animated.Value(0)).current;
  const hasShownConfetti = useRef(false);

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setActiveRoadmap(parsed);
        }
      } catch (e) {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveActiveRoadmap = async (data) => {
    try {
      if (data) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      // ignore
    }
  };

  const startRoadmap = (roadmap) => {
    const data = {
      ...roadmap,
      startDate: new Date().toISOString(),
    };
    setActiveRoadmap(data);
    saveActiveRoadmap(data);
  };

  const quitRoadmap = () => {
    Alert.alert(
      'Quit Roadmap',
      'Are you sure you want to quit this roadmap? Your progress will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Quit',
          style: 'destructive',
          onPress: () => {
            setActiveRoadmap(null);
            saveActiveRoadmap(null);
          },
        },
      ]
    );
  };

  // Card entrance stagger
  useEffect(() => {
    if (!loading && !activeRoadmap) {
      const animations = cardAnims.map((anim, i) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: i * 100,
          useNativeDriver: true,
        })
      );
      Animated.stagger(100, animations).start();
    } else if (!activeRoadmap) {
      cardAnims.forEach((a) => a.setValue(0));
    }
  }, [loading, activeRoadmap]);

  // Progress bar fill
  useEffect(() => {
    if (activeRoadmap) {
      const currentWeek = getCurrentWeek(activeRoadmap.startDate);
      const progress = Math.min(currentWeek / activeRoadmap.duration, 1);
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 600,
        useNativeDriver: false,
      }).start();
    } else {
      progressAnim.setValue(0);
    }
  }, [activeRoadmap]);

  // Pulsing dot for current week
  useEffect(() => {
    if (!activeRoadmap) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeRoadmap]);

  // Confetti when phase completed (show once per session when user has completed phases)
  useEffect(() => {
    if (!activeRoadmap || hasShownConfetti.current) return;
    const currentWeek = getCurrentWeek(activeRoadmap.startDate);
    const phaseIndex = getPhaseForWeek(activeRoadmap.phases, currentWeek);
    if (phaseIndex > 0) {
      hasShownConfetti.current = true;
      setShowConfetti(true);
      confettiVisible.setValue(1);
      Animated.timing(confettiVisible, {
        toValue: 0,
        duration: 2500,
        useNativeDriver: true,
      }).start(() => setShowConfetti(false));
    }
  }, [activeRoadmap]);

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading...</Text>
      </View>
    );
  }

  // Selection view: no active roadmap
  if (!activeRoadmap) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Fitness Roadmaps</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Choose a pre-built journey to guide your progress
          </Text>
        </View>

        {ROADMAPS.map((roadmap, index) => {
          const opacity = cardAnims[index]?.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1],
          }) ?? 1;
          const translateY = cardAnims[index]?.interpolate({
            inputRange: [0, 1],
            outputRange: [30, 0],
          }) ?? 0;

          return (
            <Animated.View
              key={roadmap.id}
              style={[
                styles.cardWrapper,
                {
                  opacity,
                  transform: [{ translateY }],
                },
              ]}
            >
              <View
                style={[
                  styles.roadmapCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderLeftWidth: 4,
                    borderLeftColor: roadmap.color,
                  },
                ]}
              >
                <View style={[styles.cardAccent, { backgroundColor: roadmap.color + '18' }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{roadmap.title}</Text>
                  <Text style={[styles.cardGoal, { color: roadmap.color }]}>{roadmap.goal}</Text>
                  <Text style={[styles.cardDuration, { color: colors.textSecondary }]}>
                    {roadmap.duration} weeks
                  </Text>
                  <Text style={[styles.cardDesc, { color: colors.textTertiary }]}>
                    {roadmap.description}
                  </Text>
                  <TouchableOpacity
                    style={[styles.startButton, { backgroundColor: roadmap.color }]}
                    onPress={() => startRoadmap(roadmap)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.startButtonText}>Start Journey</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    );
  }

  // Progress view: active roadmap
  const currentWeek = getCurrentWeek(activeRoadmap.startDate);
  const currentPhaseIndex = getPhaseForWeek(activeRoadmap.phases, currentWeek);
  const currentPhase = activeRoadmap.phases[currentPhaseIndex] ?? activeRoadmap.phases[0];
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.progressContainer}>
      {showConfetti && (
        <ConfettiOverlay visible={confettiVisible} />
      )}
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.progressHeader}>
        <View style={styles.progressTitleRow}>
          <Text style={[styles.progressTitle, { color: colors.text }]}>{activeRoadmap.title}</Text>
          <TouchableOpacity onPress={quitRoadmap} hitSlop={12}>
            <Text style={[styles.quitText, { color: colors.error }]}>Quit</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
          Week {currentWeek} of {activeRoadmap.duration}
        </Text>
        <View style={[styles.progressBarBg, { backgroundColor: colors.surfaceAlt }]}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                backgroundColor: activeRoadmap.color,
                width: progressWidth,
              },
            ]}
          />
        </View>
      </View>

      {/* Current week highlight */}
      <View
        style={[
          styles.currentWeekCard,
          {
            backgroundColor: colors.surface,
            borderColor: activeRoadmap.color + '50',
            borderWidth: 1,
          },
        ]}
      >
        <Text style={[styles.currentWeekLabel, { color: colors.textSecondary }]}>
          Current Phase
        </Text>
        <Text style={[styles.currentWeekTitle, { color: colors.text }]}>
          Weeks {currentPhase.weeks[0]}-{currentPhase.weeks[1]}: {currentPhase.title}
        </Text>
        <View style={styles.calorieBadge}>
          <Text style={[styles.calorieText, { color: activeRoadmap.color }]}>
            {currentPhase.calorie} cal
          </Text>
        </View>
        <Text style={[styles.tipsLabel, { color: colors.textSecondary }]}>Tips</Text>
        {currentPhase.tips.map((tip, i) => (
          <Text key={i} style={[styles.tipItem, { color: colors.text }]}>
            • {tip}
          </Text>
        ))}
      </View>

      {/* Timeline */}
      <Text style={[styles.timelineTitle, { color: colors.text }]}>Timeline</Text>
      <View style={styles.timeline}>
        {activeRoadmap.phases.map((phase, index) => {
          const isCompleted = currentWeek > phase.weeks[1];
          const isCurrent = currentWeek >= phase.weeks[0] && currentWeek <= phase.weeks[1];

          return (
            <View key={index} style={styles.timelineItem}>
              <View style={styles.timelineDotRow}>
                <Animated.View
                  style={[
                    styles.timelineDot,
                    {
                      backgroundColor: isCompleted
                        ? activeRoadmap.color
                        : isCurrent
                        ? activeRoadmap.color
                        : 'transparent',
                      borderColor: activeRoadmap.color,
                      borderWidth: 2,
                      transform: isCurrent ? [{ scale: pulseAnim }] : [],
                    },
                  ]}
                />
                {index < activeRoadmap.phases.length - 1 && (
                  <View
                    style={[
                      styles.timelineLine,
                      {
                        backgroundColor: isCompleted ? activeRoadmap.color : colors.border,
                      },
                    ]}
                  />
                )}
              </View>
              <View
                style={[
                  styles.timelineContent,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isCurrent ? activeRoadmap.color + '40' : colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text style={[styles.timelineWeekRange, { color: colors.textSecondary }]}>
                  Weeks {phase.weeks[0]}-{phase.weeks[1]}
                </Text>
                <Text style={[styles.timelinePhaseTitle, { color: colors.text }]}>
                  {phase.title}
                </Text>
                <Text style={[styles.timelineCalorie, { color: activeRoadmap.color }]}>
                  {phase.calorie}
                </Text>
                <View style={styles.timelineTips}>
                  {phase.tips.slice(0, 2).map((t, i) => (
                    <Text key={i} style={[styles.timelineTip, { color: colors.textTertiary }]}>
                      {t}
                    </Text>
                  ))}
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <TouchableOpacity
        style={[styles.quitButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={quitRoadmap}
      >
        <Text style={[styles.quitButtonText, { color: colors.error }]}>Quit Roadmap</Text>
      </TouchableOpacity>
    </ScrollView>
    </View>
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
  loadingText: {
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  header: {
    marginBottom: SIZES.paddingLg,
  },
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: SIZES.paddingSm,
  },
  subtitle: {
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  cardWrapper: {
    marginBottom: SIZES.padding,
  },
  roadmapCard: {
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
  cardAccent: {
    padding: SIZES.padding,
  },
  cardTitle: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
    marginBottom: 4,
  },
  cardGoal: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: 4,
  },
  cardDuration: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginBottom: SIZES.paddingSm,
  },
  cardDesc: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginBottom: SIZES.padding,
    lineHeight: 20,
  },
  startButton: {
    paddingVertical: SIZES.paddingSm,
    paddingHorizontal: SIZES.padding,
    borderRadius: SIZES.radius,
    alignSelf: 'flex-start',
  },
  startButtonText: {
    color: '#fff',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  progressHeader: {
    marginBottom: SIZES.paddingLg,
  },
  progressTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  progressTitle: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
  },
  quitText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  progressSubtitle: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    marginBottom: SIZES.padding,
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
  currentWeekCard: {
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.paddingLg,
  },
  currentWeekLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  currentWeekTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: SIZES.paddingSm,
  },
  calorieBadge: {
    alignSelf: 'flex-start',
    marginBottom: SIZES.padding,
  },
  calorieText: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  tipsLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  tipItem: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginBottom: 2,
    lineHeight: 20,
  },
  timelineTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: SIZES.padding,
  },
  timeline: {
    marginBottom: SIZES.paddingLg,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: SIZES.padding,
  },
  progressContainer: {
    flex: 1,
  },
  timelineDotRow: {
    alignItems: 'center',
    marginRight: SIZES.padding,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  timelineLine: {
    width: 2,
    height: 60,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
  },
  timelineWeekRange: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
    marginBottom: 2,
  },
  timelinePhaseTitle: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: 2,
  },
  timelineCalorie: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  timelineTips: {
    gap: 2,
  },
  timelineTip: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  quitButton: {
    paddingVertical: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    alignItems: 'center',
  },
  quitButtonText: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default RoadmapsScreen;
