import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  ScrollView,
  RefreshControl,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Swipeable } from 'react-native-gesture-handler';
import { foodAPI, customFoodAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import { formatDate, formatDateDisplay } from '../utils/helpers';

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', color: '#F59E0B' },
  { key: 'lunch', label: 'Lunch', color: '#10B981' },
  { key: 'dinner', label: 'Dinner', color: '#8B5CF6' },
  { key: 'snack', label: 'Snack', color: '#F97316' },
];

const TABS = [
  { key: 'log', label: 'Log' },
  { key: 'search', label: 'Search' },
  { key: 'myfoods', label: 'My Foods' },
];

const FoodLoggerScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState('log');
  const [foodLogs, setFoodLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [myFoods, setMyFoods] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state for Add Food modal
  const [formName, setFormName] = useState('');
  const [formCalories, setFormCalories] = useState('');
  const [formProtein, setFormProtein] = useState('');
  const [formCarbs, setFormCarbs] = useState('');
  const [formFat, setFormFat] = useState('');
  const [formServingSize, setFormServingSize] = useState('');
  const [formMealType, setFormMealType] = useState('breakfast');

  // Animations
  const modalSlideAnim = useRef(new Animated.Value(0)).current;
  const tabFadeAnim = useRef(new Animated.Value(1)).current;

  const dateStr = formatDate(selectedDate);

  const loadFoodLogs = useCallback(async () => {
    try {
      const res = await foodAPI.getLogs(dateStr);
      setFoodLogs(res.data?.data || res.data || []);
    } catch (err) {
      setFoodLogs([]);
    }
  }, [dateStr]);

  const loadMyFoods = useCallback(async () => {
    try {
      const res = await customFoodAPI.getAll();
      setMyFoods(res.data?.data || res.data || []);
    } catch (err) {
      setMyFoods([]);
    }
  }, []);

  const searchDatabase = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      const res = await foodAPI.searchDatabase(encodeURIComponent(query.trim()));
      setSearchResults(res.data?.data || res.data || []);
    } catch (err) {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFoodLogs();
      if (activeTab === 'myfoods') loadMyFoods();
    }, [loadFoodLogs, loadMyFoods, activeTab])
  );

  useEffect(() => {
    loadFoodLogs();
  }, [dateStr, loadFoodLogs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'search') searchDatabase(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, activeTab, searchDatabase]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadFoodLogs(), loadMyFoods()]);
    setRefreshing(false);
  }, [loadFoodLogs, loadMyFoods]);

  const changeDate = (delta) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + delta);
    setSelectedDate(newDate);
  };

  const groupedLogs = foodLogs.reduce((acc, item) => {
    const meal = item.mealType || 'snack';
    if (!acc[meal]) acc[meal] = [];
    acc[meal].push(item);
    return acc;
  }, {});

  const dailyTotals = foodLogs.reduce(
    (acc, item) => ({
      calories: acc.calories + (Number(item.calories) || 0),
      protein: acc.protein + (Number(item.protein) || 0),
      carbs: acc.carbs + (Number(item.carbs) || 0),
      fat: acc.fat + (Number(item.fat) || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const openAddModal = (prefill = null) => {
    if (prefill) {
      setFormName(prefill.name || '');
      setFormCalories(String(prefill.calories ?? ''));
      setFormProtein(String(prefill.protein ?? ''));
      setFormCarbs(String(prefill.carbs ?? ''));
      setFormFat(String(prefill.fat ?? ''));
      setFormServingSize(prefill.servingSize || '');
      setFormMealType(prefill.mealType || 'breakfast');
    } else {
      setFormName('');
      setFormCalories('');
      setFormProtein('');
      setFormCarbs('');
      setFormFat('');
      setFormServingSize('');
      setFormMealType('breakfast');
    }
    setModalData(prefill);
    setModalVisible(true);
    Animated.spring(modalSlideAnim, {
      toValue: 1,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(modalSlideAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setModalData(null);
    });
  };

  const handleAddToLog = async () => {
    const name = formName.trim();
    if (!name) {
      Alert.alert('Error', 'Please enter a food name');
      return;
    }
    const calories = Number(formCalories) || 0;
    setSubmitting(true);
    try {
      await foodAPI.addLog({
        name,
        calories,
        protein: Number(formProtein) || 0,
        carbs: Number(formCarbs) || 0,
        fat: Number(formFat) || 0,
        servingSize: formServingSize.trim() || undefined,
        mealType: formMealType,
        date: dateStr,
      });
      closeModal();
      loadFoodLogs();
      loadMyFoods();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add food');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id) => {
    Alert.alert('Delete', 'Remove this food from your log?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await foodAPI.deleteLog(id);
            loadFoodLogs();
          } catch (err) {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const handleDeleteCustomFood = async (id) => {
    Alert.alert('Delete', 'Remove this from My Foods?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await customFoodAPI.delete(id);
            loadMyFoods();
          } catch (err) {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const switchTab = (tab) => {
    Animated.sequence([
      Animated.timing(tabFadeAnim, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(tabFadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
    setActiveTab(tab);
    if (tab === 'myfoods') loadMyFoods();
  };

  const modalTranslateY = modalSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [500, 0],
  });

  const renderLogSwipeActions = (item) => (
    <View style={styles.swipeActionContainer}>
      <TouchableOpacity
        style={[styles.swipeDeleteBtn, { backgroundColor: COLORS.error }]}
        onPress={() => handleDeleteLog(item.id)}
      >
        <Text style={styles.deleteBtnText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  const renderMealSection = (mealKey, items) => {
    const meal = MEAL_TYPES.find((m) => m.key === mealKey) || MEAL_TYPES[3];
    const subtotal = items.reduce((sum, i) => sum + (Number(i.calories) || 0), 0);
    return (
      <View key={mealKey} style={styles.mealSection}>
        <View style={[styles.mealHeader, { backgroundColor: meal.color + '20', borderColor: meal.color + '40' }]}>
          <Text style={[styles.mealHeaderText, { color: meal.color }]}>{meal.label}</Text>
          <Text style={[styles.mealSubtotal, { color: meal.color }]}>{subtotal} cal</Text>
        </View>
        {items.map((item) => (
          <View key={item.id} style={styles.swipeableContainer}>
            <Swipeable
              renderRightActions={() => renderLogSwipeActions(item)}
              overshootRight={false}
            >
            <View style={[styles.logItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.logItemContent}>
                <Text style={[styles.logItemName, { color: colors.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.logItemCalories, { color: colors.textSecondary }]}>
                  {item.calories || 0} cal
                </Text>
                <Text style={[styles.logItemMacros, { color: colors.textTertiary }]}>
                  P: {item.protein || 0}g · C: {item.carbs || 0}g · F: {item.fat || 0}g
                </Text>
              </View>
            </View>
          </Swipeable>
          </View>
        ))}
      </View>
    );
  };

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity
      style={[styles.searchItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => openAddModal(item)}
      activeOpacity={0.7}
    >
      <View style={styles.searchItemMain}>
        <Text style={[styles.searchItemName, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.searchItemMeta, { color: colors.textSecondary }]}>
          {item.calories || 0} cal · {item.servingSize || '1 serving'}
        </Text>
      </View>
      {item.category && (
        <View style={[styles.categoryBadge, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.categoryBadgeText, { color: colors.textSecondary }]}>{item.category}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderMyFoodSwipeActions = (item) => (
    <View style={styles.swipeActionContainer}>
      <TouchableOpacity
        style={[styles.swipeDeleteBtn, { backgroundColor: COLORS.error }]}
        onPress={() => handleDeleteCustomFood(item.id)}
      >
        <Text style={styles.deleteBtnText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  const renderMyFoodItem = ({ item }) => (
    <View style={styles.swipeableContainer}>
      <Swipeable
        renderRightActions={() => renderMyFoodSwipeActions(item)}
        overshootRight={false}
      >
      <TouchableOpacity
        style={[styles.myFoodItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => openAddModal(item)}
        activeOpacity={0.7}
      >
        <View style={styles.myFoodItemContent}>
          <Text style={[styles.myFoodItemName, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.myFoodItemMeta, { color: colors.textSecondary }]}>
            {item.calories || 0} cal · Used {item.timesUsed ?? item.times_used ?? 0}×
          </Text>
        </View>
      </TouchableOpacity>
    </Swipeable>
    </View>
  );

  const renderLogTab = () => (
    <Animated.View style={[styles.tabContent, { opacity: tabFadeAnim }]}>
      <View style={[styles.dailyTotalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.dailyTotalLabel, { color: colors.textSecondary }]}>Daily Total</Text>
        <Text style={[styles.dailyTotalCal, { color: colors.text }]}>{dailyTotals.calories} cal</Text>
        <View style={styles.macroRow}>
          <Text style={[styles.macroText, { color: COLORS.protein }]}>P: {dailyTotals.protein}g</Text>
          <Text style={[styles.macroText, { color: COLORS.carbs }]}>C: {dailyTotals.carbs}g</Text>
          <Text style={[styles.macroText, { color: COLORS.fat }]}>F: {dailyTotals.fat}g</Text>
        </View>
      </View>
      <ScrollView
        style={styles.logScroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textTertiary} />
        }
      >
        {MEAL_TYPES.map((m) => groupedLogs[m.key]?.length > 0 && renderMealSection(m.key, groupedLogs[m.key]))}
        {foodLogs.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No foods logged yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
              Tap + to add your first food
            </Text>
          </View>
        )}
      </ScrollView>
    </Animated.View>
  );

  const renderSearchTab = () => (
    <Animated.View style={[styles.tabContent, { opacity: tabFadeAnim }]}>
      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search food database..."
          placeholderTextColor={colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
        />
      </View>
      {searchLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id || item.name + item.calories}
          renderItem={renderSearchResult}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            searchQuery.trim() ? (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No results found</Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Search for foods</Text>
                <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
                  Type to search the database
                </Text>
              </View>
            )
          }
        />
      )}
    </Animated.View>
  );

  const renderMyFoodsTab = () => (
    <Animated.View style={[styles.tabContent, { opacity: tabFadeAnim }]}>
      <FlatList
        data={myFoods}
        keyExtractor={(item) => item.id}
        renderItem={renderMyFoodItem}
        contentContainerStyle={[styles.listContent, styles.myFoodsList]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textTertiary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No custom foods yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
              Add foods manually and they'll appear here
            </Text>
          </View>
        }
      />
    </Animated.View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Date header */}
      <View style={[styles.dateHeader, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.dateArrow}>
          <Text style={[styles.dateArrowText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.dateText, { color: colors.text }]}>{formatDateDisplay(selectedDate)}</Text>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.dateArrow}>
          <Text style={[styles.dateArrowText, { color: colors.text }]}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && [styles.tabActive, { borderBottomColor: COLORS.primary }],
            ]}
            onPress={() => switchTab(tab.key)}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab.key ? COLORS.primary : colors.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab content */}
      {activeTab === 'log' && renderLogTab()}
      {activeTab === 'search' && renderSearchTab()}
      {activeTab === 'myfoods' && renderMyFoodsTab()}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: COLORS.primary }]}
        onPress={() => openAddModal()}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Food Modal */}
      <Modal visible={modalVisible} transparent animationType="none">
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeModal}
          />
          <Animated.View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                transform: [{ translateY: modalTranslateY }],
              },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add Food</Text>

            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.modalForm}
            >
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={[styles.inputGroup, { borderColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Food Name</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="e.g. Grilled Chicken"
                    placeholderTextColor={colors.textTertiary}
                    value={formName}
                    onChangeText={setFormName}
                  />
                </View>
                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, styles.inputHalf, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Calories</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={formCalories}
                      onChangeText={setFormCalories}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.inputGroup, styles.inputHalf, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Serving Size</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="e.g. 1 cup"
                      placeholderTextColor={colors.textTertiary}
                      value={formServingSize}
                      onChangeText={setFormServingSize}
                    />
                  </View>
                </View>
                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, styles.inputThird, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Protein (g)</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={formProtein}
                      onChangeText={setFormProtein}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.inputGroup, styles.inputThird, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Carbs (g)</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={formCarbs}
                      onChangeText={setFormCarbs}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.inputGroup, styles.inputThird, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Fat (g)</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={formFat}
                      onChangeText={setFormFat}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 16 }]}>
                  Meal Type
                </Text>
                <View style={styles.mealTypeRow}>
                  {MEAL_TYPES.map((m) => (
                    <TouchableOpacity
                      key={m.key}
                      style={[
                        styles.mealTypeBtn,
                        {
                          backgroundColor: formMealType === m.key ? m.color + '30' : colors.surfaceAlt,
                          borderColor: formMealType === m.key ? m.color : colors.border,
                        },
                      ]}
                      onPress={() => setFormMealType(m.key)}
                    >
                      <Text
                        style={[
                          styles.mealTypeBtnText,
                          { color: formMealType === m.key ? m.color : colors.textSecondary },
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.addButton, submitting && styles.addButtonDisabled]}
                  onPress={handleAddToLog}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.addButtonText}>Add to Log</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </KeyboardAvoidingView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.padding,
    borderBottomWidth: 1,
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: SIZES.padding,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomWidth: 3,
  },
  tabText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  tabContent: {
    flex: 1,
  },
  dailyTotalCard: {
    margin: SIZES.padding,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  dailyTotalLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  dailyTotalCal: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
  },
  macroRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  macroText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  logScroll: {
    flex: 1,
  },
  mealSection: {
    marginBottom: SIZES.paddingLg,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.paddingSm,
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.paddingSm,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
  },
  mealHeaderText: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  mealSubtotal: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  logItemContent: {
    flex: 1,
  },
  logItemName: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  logItemCalories: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  logItemMacros: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
    color: COLORS.textTertiary,
  },
  swipeableContainer: {
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.paddingSm,
  },
  swipeActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  swipeDeleteBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderRadius: SIZES.radius,
  },
  deleteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    marginLeft: 8,
  },
  deleteBtnText: {
    color: '#fff',
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  searchBar: {
    margin: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    paddingHorizontal: SIZES.padding,
  },
  searchInput: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    paddingVertical: 12,
  },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.paddingSm,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  searchItemMain: {
    flex: 1,
  },
  searchItemName: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  searchItemMeta: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: SIZES.radiusSm,
    marginLeft: 8,
  },
  categoryBadgeText: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
  },
  myFoodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  myFoodItemContent: {
    flex: 1,
  },
  myFoodItemName: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  myFoodItemMeta: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  listContent: {
    paddingBottom: 100,
  },
  myFoodsList: {
    paddingHorizontal: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    padding: SIZES.paddingLg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  emptySubtext: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
    ...FONTS.medium,
    lineHeight: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: SIZES.radiusXl,
    borderTopRightRadius: SIZES.radiusXl,
    paddingTop: 12,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalForm: {
    paddingHorizontal: SIZES.padding,
  },
  inputGroup: {
    marginBottom: 16,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    padding: SIZES.padding,
  },
  inputHalf: {
    flex: 1,
  },
  inputThird: {
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  input: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    paddingVertical: 4,
  },
  mealTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  mealTypeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  mealTypeBtnText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  addButtonDisabled: {
    opacity: 0.7,
  },
  addButtonText: {
    color: '#fff',
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
});

export default FoodLoggerScreen;
