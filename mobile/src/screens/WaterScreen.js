import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Animated,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { waterAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import { formatDate, formatDateDisplay } from '../utils/helpers';

const QUICK_AMOUNTS = [150, 250, 500];
const DEFAULT_WATER_TARGET = 2500;

const WaterScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [adding, setAdding] = useState(false);

  const waterTarget = user?.dailyWaterTarget ?? DEFAULT_WATER_TARGET;
  const fillAnim = useRef(new Animated.Value(0)).current;
  const splashAnim = useRef(new Animated.Value(1)).current;
  const buttonScaleAnims = useRef({}).current;

  const getButtonAnim = (key) => {
    if (!buttonScaleAnims[key]) {
      buttonScaleAnims[key] = new Animated.Value(1);
    }
    return buttonScaleAnims[key];
  };

  const animateButtonPress = (key) => {
    const anim = getButtonAnim(key);
    Animated.sequence([
      Animated.timing(anim, {
        toValue: 0.92,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(anim, {
        toValue: 1,
        tension: 200,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateSplash = () => {
    splashAnim.setValue(1);
    Animated.sequence([
      Animated.timing(splashAnim, {
        toValue: 1.03,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(splashAnim, {
        toValue: 1,
        tension: 150,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const updateFillAnimation = useCallback(() => {
    const percentage = waterTarget > 0 ? Math.min(total / waterTarget, 1) : 0;
    Animated.timing(fillAnim, {
      toValue: percentage,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [total, waterTarget]);

  useEffect(() => {
    updateFillAnimation();
  }, [updateFillAnimation]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const dateStr = formatDate(selectedDate);
      const res = await waterAPI.getLogs(dateStr);
      setLogs(res.data.logs || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load water logs');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const changeDate = (delta) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + delta);
    setSelectedDate(newDate);
  };

  const addWater = async (amount) => {
    const numAmount = typeof amount === 'number' ? amount : parseInt(amount, 10);
    if (!numAmount || numAmount < 1) {
      Alert.alert('Error', 'Please enter a valid amount (min 1 ml)');
      return;
    }
    try {
      setAdding(true);
      await waterAPI.addLog({
        amount: numAmount,
        date: selectedDate,
      });
      setTotal((prev) => prev + numAmount);
      setLogs((prev) => [
        { _id: Date.now().toString(), amount: numAmount, createdAt: new Date() },
        ...prev,
      ]);
      animateSplash();
      setCustomAmount('');
      setShowCustomInput(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add water');
    } finally {
      setAdding(false);
    }
  };

  const handleQuickAdd = (amount) => {
    animateButtonPress(`quick-${amount}`);
    addWater(amount);
  };

  const handleCustomAdd = () => {
    if (customAmount.trim()) {
      addWater(customAmount);
    } else {
      setShowCustomInput(true);
    }
  };

  const percentage = waterTarget > 0 ? Math.round((total / waterTarget) * 100) : 0;

  const fillHeight = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200],
  });

  const renderLogItem = ({ item }) => {
    const time = item.createdAt
      ? new Date(item.createdAt).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      : '--';
    return (
      <View
        style={[
          styles.logItem,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.logItemTime, { color: colors.textSecondary }]}>{time}</Text>
        <Text style={[styles.logItemAmount, { color: COLORS.water }]}>+{item.amount} ml</Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Date navigation */}
      <View style={styles.dateNav}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.dateArrow} hitSlop={12}>
          <Text style={[styles.dateArrowText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.dateText, { color: colors.text }]}>
          {formatDateDisplay(selectedDate)}
        </Text>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.dateArrow} hitSlop={12}>
          <Text style={[styles.dateArrowText, { color: colors.text }]}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Water visualization */}
      <View style={styles.vizContainer}>
        <Animated.View
          style={[
            styles.glassContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{ scale: splashAnim }],
            },
          ]}
        >
          <View style={[styles.glassBackground, { backgroundColor: COLORS.waterLight + '30' }]}>
            <Animated.View
              style={[
                styles.waterFill,
                {
                  height: fillHeight,
                  backgroundColor: COLORS.water,
                },
              ]}
            />
          </View>
          <View style={styles.glassOverlay}>
            <Text style={[styles.amountText, { color: colors.text }]}>
              {total} / {waterTarget} ml
            </Text>
            <Text style={[styles.percentageText, { color: colors.textSecondary }]}>
              {percentage}%
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Quick add buttons */}
      <View style={styles.quickAddRow}>
        {QUICK_AMOUNTS.map((amount) => (
          <Animated.View
            key={amount}
            style={{ transform: [{ scale: getButtonAnim(`quick-${amount}`) }] }}
          >
            <TouchableOpacity
              style={[
                styles.quickButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => handleQuickAdd(amount)}
              disabled={adding}
              activeOpacity={0.8}
            >
              <Text style={[styles.quickButtonText, { color: COLORS.water }]}>+{amount}ml</Text>
            </TouchableOpacity>
          </Animated.View>
        ))}
        <TouchableOpacity
          style={[
            styles.quickButton,
            styles.customButton,
            {
              backgroundColor: showCustomInput ? COLORS.water + '20' : colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={() => setShowCustomInput(!showCustomInput)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.quickButtonText,
              { color: showCustomInput ? COLORS.water : colors.textSecondary },
            ]}
          >
            Custom
          </Text>
        </TouchableOpacity>
      </View>

      {showCustomInput && (
        <View style={[styles.customRow, { borderColor: colors.border }]}>
          <TextInput
            style={[styles.customInput, { color: colors.text, borderColor: colors.border }]}
            placeholder="Amount (ml)"
            placeholderTextColor={colors.textTertiary}
            value={customAmount}
            onChangeText={setCustomAmount}
            keyboardType="number-pad"
          />
          <TouchableOpacity
            style={[styles.addButton, adding && styles.addButtonDisabled]}
            onPress={handleCustomAdd}
            disabled={adding}
          >
            {adding ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.addButtonText}>Add</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Water log list */}
      <View style={styles.logSection}>
        <Text style={[styles.logSectionTitle, { color: colors.text }]}>Today's Log</Text>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={COLORS.water} />
          </View>
        ) : (
          <FlatList
            data={logs}
            keyExtractor={(item) => item._id}
            renderItem={renderLogItem}
            contentContainerStyle={styles.logListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={COLORS.water}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyLog}>
                <Text style={[styles.emptyLogText, { color: colors.textSecondary }]}>
                  No water logged yet
                </Text>
                <Text style={[styles.emptyLogSubtext, { color: colors.textTertiary }]}>
                  Tap a quick add button above to start
                </Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: SIZES.padding,
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  dateArrow: {
    padding: 8,
  },
  dateArrowText: {
    fontSize: SIZES.xl,
    ...FONTS.medium,
  },
  dateText: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  vizContainer: {
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLg,
    marginBottom: SIZES.paddingLg,
  },
  glassContainer: {
    width: '100%',
    height: 200,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    overflow: 'hidden',
  },
  glassBackground: {
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: SIZES.radiusLg - 2,
  },
  waterFill: {
    width: '100%',
    borderBottomLeftRadius: SIZES.radiusLg - 4,
    borderBottomRightRadius: SIZES.radiusLg - 4,
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountText: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
  },
  percentageText: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    marginTop: 4,
  },
  quickAddRow: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    gap: 10,
    marginBottom: SIZES.padding,
  },
  quickButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    alignItems: 'center',
  },
  customButton: {
    flex: 1,
  },
  quickButtonText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  customRow: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    gap: 10,
    marginBottom: SIZES.padding,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding,
    paddingVertical: 12,
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  addButton: {
    backgroundColor: COLORS.water,
    paddingHorizontal: 24,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  addButtonDisabled: {
    opacity: 0.7,
  },
  addButtonText: {
    color: '#fff',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  logSection: {
    flex: 1,
    paddingHorizontal: SIZES.padding,
  },
  logSectionTitle: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: SIZES.paddingSm,
  },
  logListContent: {
    paddingBottom: SIZES.paddingLg,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.paddingSm,
    borderWidth: 1,
  },
  logItemTime: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  logItemAmount: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  loadingContainer: {
    padding: SIZES.paddingLg,
    alignItems: 'center',
  },
  emptyLog: {
    padding: SIZES.paddingLg,
    alignItems: 'center',
  },
  emptyLogText: {
    fontSize: SIZES.base,
    ...FONTS.regular,
  },
  emptyLogSubtext: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 4,
  },
});

export default WaterScreen;
