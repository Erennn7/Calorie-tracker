import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
  Alert,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline, Polygon, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { weightAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import { formatDate } from '../utils/helpers';

const CHART_WIDTH = Dimensions.get('window').width - SIZES.padding * 4;
const CHART_HEIGHT = 200;
const PADDING = { left: 40, right: 16, top: 16, bottom: 36 };

const PERIODS = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: '3months', label: '3 Months' },
];

const WeightChart = ({ data, colors, drawProgress }) => {
  if (!data || data.length < 2) return null;

  const weights = data.map((d) => parseFloat(d.weight));
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const range = maxW - minW || 1;
  const paddedMin = minW - range * 0.1;
  const paddedMax = maxW + range * 0.1;
  const paddedRange = paddedMax - paddedMin;

  const plotWidth = CHART_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;

  const getX = (i) => PADDING.left + (i / Math.max(data.length - 1, 1)) * plotWidth * drawProgress;
  const getY = (w) => PADDING.top + plotHeight - ((w - paddedMin) / paddedRange) * plotHeight;

  const points = data.map((d, i) => `${getX(i)},${getY(parseFloat(d.weight))}`).join(' ');
  const areaPoints = `${PADDING.left},${PADDING.top + plotHeight} ${points} ${PADDING.left + plotWidth * drawProgress},${PADDING.top + plotHeight}`;

  return (
    <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
      <Defs>
        <LinearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLORS.primary} stopOpacity="0.3" />
          <Stop offset="1" stopColor={COLORS.primary} stopOpacity="0" />
        </LinearGradient>
      </Defs>

      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
        <Line
          key={`h-${i}`}
          x1={PADDING.left}
          y1={PADDING.top + plotHeight * (1 - t)}
          x2={PADDING.left + plotWidth}
          y2={PADDING.top + plotHeight * (1 - t)}
          stroke={colors.border}
          strokeWidth={0.5}
          strokeDasharray="4,4"
        />
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
        <Line
          key={`v-${i}`}
          x1={PADDING.left + plotWidth * t}
          y1={PADDING.top}
          x2={PADDING.left + plotWidth * t}
          y2={PADDING.top + plotHeight}
          stroke={colors.border}
          strokeWidth={0.5}
          strokeDasharray="4,4"
        />
      ))}

      {/* Gradient fill below line */}
      <Polygon
        points={areaPoints}
        fill="url(#chartGradient)"
        stroke="none"
      />

      {/* Trend line */}
      <Polyline
        points={points}
        fill="none"
        stroke={COLORS.primary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Data point dots */}
      {data.map((d, i) => (
        <Circle
          key={d.id || i}
          cx={getX(i)}
          cy={getY(parseFloat(d.weight))}
          r={4}
          fill={COLORS.primary}
          stroke={colors.surface}
          strokeWidth={2}
        />
      ))}
    </Svg>
  );
};

const WeightScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();

  const [weightLogs, setWeightLogs] = useState([]);
  const [period, setPeriod] = useState('month');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logWeight, setLogWeight] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [logSuccess, setLogSuccess] = useState(false);

  const chartDrawAnim = useRef(new Animated.Value(0)).current;
  const [chartDrawProgress, setChartDrawProgress] = useState(0);
  const statAnims = useRef([0, 1, 2, 3, 4, 5].map(() => new Animated.Value(0))).current;
  const successScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const listenerId = chartDrawAnim.addListener((v) => setChartDrawProgress(typeof v === 'object' ? v.value : v));
    return () => chartDrawAnim.removeListener(listenerId);
  }, [chartDrawAnim]);

  const loadData = useCallback(async () => {
    try {
      const res = await weightAPI.getLogs(period);
      const logs = res.data?.data || res.data || [];
      setWeightLogs(Array.isArray(logs) ? logs : []);
    } catch (err) {
      setWeightLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    if (weightLogs.length >= 2) {
      chartDrawAnim.setValue(0);
      Animated.timing(chartDrawAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false,
      }).start();
    }
  }, [weightLogs, period]);

  useEffect(() => {
    if (weightLogs.length > 0) {
      statAnims.forEach((anim, i) => {
        anim.setValue(0);
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: 100 + i * 80,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [weightLogs]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleLogWeight = async () => {
    const w = parseFloat(logWeight);
    if (isNaN(w) || w < 20 || w > 300) {
      Alert.alert('Invalid Weight', 'Please enter a valid weight in kg (20-300).');
      return;
    }
    setSubmitting(true);
    try {
      await weightAPI.addLog({ weight: w, date: formatDate(new Date()) });
      setLogWeight('');
      setLogSuccess(true);
      successScaleAnim.setValue(1);
      Animated.sequence([
        Animated.timing(successScaleAnim, {
          toValue: 1.2,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(successScaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      loadData();
      setTimeout(() => setLogSuccess(false), 2000);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to log weight');
    } finally {
      setSubmitting(false);
    }
  };

  const sortedLogs = [...weightLogs].sort((a, b) => new Date(a.date) - new Date(b.date));
  const currentWeight = sortedLogs.length > 0
    ? parseFloat(sortedLogs[sortedLogs.length - 1].weight)
    : user?.weight
      ? parseFloat(user.weight)
      : null;

  const stats = sortedLogs.length >= 2
    ? (() => {
        const weights = sortedLogs.map((d) => parseFloat(d.weight));
        const start = weights[0];
        const current = weights[weights.length - 1];
        const change = current - start;
        const min = Math.min(...weights);
        const max = Math.max(...weights);
        const avg = weights.reduce((s, w) => s + w, 0) / weights.length;
        return { start, current, change, min, max, avg };
      })()
    : null;


  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textTertiary} />
        }
      >
        <Text style={[styles.title, { color: colors.text }]}>Weight Progress</Text>

        {/* Current Weight */}
        <View style={[styles.currentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.currentLabel, { color: colors.textSecondary }]}>Current Weight</Text>
          <Text style={[styles.currentValue, { color: colors.text }]}>
            {currentWeight != null ? `${currentWeight} kg` : '—'}
          </Text>
        </View>

        {/* Period Tabs */}
        <View style={styles.periodRow}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p.key}
              style={[
                styles.periodBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                period === p.key && [styles.periodBtnActive, { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' }],
              ]}
              onPress={() => setPeriod(p.key)}
            >
              <Text
                style={[
                  styles.periodBtnText,
                  { color: colors.text },
                  period === p.key && { color: COLORS.primary, ...FONTS.semiBold },
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Chart */}
        <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {sortedLogs.length >= 2 ? (
            <>
              <View style={styles.chartYLabels}>
                {stats && (
                  <>
                    <Text style={[styles.axisLabel, { color: colors.textTertiary }]}>
                      {stats.max.toFixed(1)}
                    </Text>
                    <Text style={[styles.axisLabel, { color: colors.textTertiary }]}>
                      {stats.min.toFixed(1)}
                    </Text>
                  </>
                )}
              </View>
              <View style={styles.chartWrapper}>
                <Animated.View>
                  <WeightChart
                    data={sortedLogs}
                    colors={colors}
                    drawProgress={drawProgress}
                  />
                </Animated.View>
              </View>
              <View style={styles.chartXLabels}>
                {sortedLogs.length > 0 && (
                  <>
                    <Text style={[styles.axisLabel, { color: colors.textTertiary }]} numberOfLines={1}>
                      {new Date(sortedLogs[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                    <Text style={[styles.axisLabel, { color: colors.textTertiary }]} numberOfLines={1}>
                      {new Date(sortedLogs[sortedLogs.length - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                  </>
                )}
              </View>
            </>
          ) : (
            <View style={styles.chartEmpty}>
              <Text style={[styles.chartEmptyText, { color: colors.textSecondary }]}>
                Log at least 2 weights to see your chart
              </Text>
            </View>
          )}
        </View>

        {/* Stats Row */}
        {stats && (
          <View style={styles.statsRow}>
            {[
              { label: 'Start', value: stats.start.toFixed(1) },
              { label: 'Current', value: stats.current.toFixed(1) },
              {
                label: 'Change',
                value: `${stats.change >= 0 ? '+' : ''}${stats.change.toFixed(1)}`,
                color: stats.change > 0 ? COLORS.error : stats.change < 0 ? COLORS.success : colors.text,
              },
              { label: 'Min', value: stats.min.toFixed(1) },
              { label: 'Max', value: stats.max.toFixed(1) },
              { label: 'Avg', value: stats.avg.toFixed(1) },
            ].map((s, i) => (
              <Animated.View
                key={s.label}
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  { opacity: statAnims[i] },
                ]}
              >
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{s.label}</Text>
                <Text style={[styles.statValue, { color: s.color || colors.text }]}>{s.value}</Text>
              </Animated.View>
            ))}
          </View>
        )}

        {/* Log Weight Section */}
        <View style={[styles.logSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.logLabel, { color: colors.textSecondary }]}>Log Weight</Text>
          <View style={styles.logRow}>
            <TextInput
              style={[styles.logInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Weight (kg)"
              placeholderTextColor={colors.textTertiary}
              value={logWeight}
              onChangeText={setLogWeight}
              keyboardType="decimal-pad"
            />
            <TouchableOpacity
              style={[styles.logBtn, logSuccess && styles.logBtnSuccess]}
              onPress={handleLogWeight}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Animated.Text
                style={[
                  styles.logBtnText,
                  { transform: [{ scale: successScaleAnim }] },
                ]}
              >
                {logSuccess ? '✓ Logged!' : submitting ? '...' : 'Log Weight'}
              </Animated.Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
    paddingBottom: SIZES.paddingXl,
  },
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: SIZES.padding,
  },
  currentCard: {
    padding: SIZES.paddingLg,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    marginBottom: SIZES.padding,
    alignItems: 'center',
  },
  currentLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  currentValue: {
    fontSize: SIZES.title,
    ...FONTS.bold,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SIZES.padding,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  periodBtnActive: {
    borderWidth: 2,
  },
  periodBtnText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  chartContainer: {
    borderRadius: SIZES.radius,
    borderWidth: 1,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    minHeight: CHART_HEIGHT + 60,
  },
  chartYLabels: {
    position: 'absolute',
    left: 8,
    top: PADDING.top,
    bottom: PADDING.bottom,
    justifyContent: 'space-between',
  },
  chartWrapper: {
    marginLeft: 32,
  },
  chartXLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    marginLeft: 32,
    paddingRight: 8,
  },
  axisLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  chartEmpty: {
    height: CHART_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartEmptyText: {
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: SIZES.padding,
  },
  statCard: {
    width: '31%',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  statLabel: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
    marginBottom: 4,
  },
  statValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  logSection: {
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  logLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 10,
  },
  logRow: {
    flexDirection: 'row',
    gap: 12,
  },
  logInput: {
    flex: 1,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  logBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.paddingLg,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
  },
  logBtnSuccess: {
    backgroundColor: COLORS.success,
  },
  logBtnText: {
    color: '#fff',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default WeightScreen;
