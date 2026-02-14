import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  Animated,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Swipeable } from 'react-native-gesture-handler';
import { exerciseAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import { formatDate, formatDateDisplay } from '../utils/helpers';

const EXERCISE_TYPES = ['cardio', 'strength', 'flexibility', 'sports', 'other'];

const ExerciseScreen = () => {
  const { colors } = useTheme();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [logs, setLogs] = useState([]);
  const [totals, setTotals] = useState({ caloriesBurned: 0, duration: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('log');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    duration: '',
    caloriesBurned: '',
    exerciseType: 'cardio',
  });
  const [submitting, setSubmitting] = useState(false);
  const modalAnim = useRef(new Animated.Value(0)).current;
  const searchDebounceRef = useRef(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const dateStr = formatDate(selectedDate);
      const res = await exerciseAPI.getLogs(dateStr);
      setLogs(res.data.logs || []);
      setTotals(res.data.totals || { caloriesBurned: 0, duration: 0 });
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load exercises');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const searchDatabase = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      setSearching(true);
      const res = await exerciseAPI.searchDatabase(query);
      setSearchResults(res.data || []);
    } catch (err) {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => searchDatabase(text), 300);
  };

  const changeDate = (delta) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + delta);
    setSelectedDate(newDate);
  };

  const openAddModal = (exercise = null) => {
    if (exercise) {
      setSelectedExercise(exercise);
      setFormData({
        name: exercise.name,
        duration: '30',
        caloriesBurned: String(Math.round((exercise.caloriesPer30Min / 30) * 30)),
        exerciseType: exercise.type || 'cardio',
      });
    } else {
      setSelectedExercise(null);
      setFormData({
        name: '',
        duration: '',
        caloriesBurned: '',
        exerciseType: 'cardio',
      });
    }
    setModalVisible(true);
    Animated.spring(modalAnim, {
      toValue: 1,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(modalAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setSelectedExercise(null);
    });
  };

  const handleDurationChange = (text) => {
    setFormData((prev) => {
      const next = { ...prev, duration: text };
      if (selectedExercise && text) {
        const duration = parseInt(text, 10) || 0;
        const calc = Math.round((selectedExercise.caloriesPer30Min / 30) * duration);
        next.caloriesBurned = String(calc);
      }
      return next;
    });
  };

  const handleLogExercise = async () => {
    const { name, duration, caloriesBurned, exerciseType } = formData;
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter exercise name');
      return;
    }
    const durationNum = parseInt(duration, 10);
    if (!durationNum || durationNum < 1) {
      Alert.alert('Error', 'Please enter valid duration (min 1)');
      return;
    }
    const caloriesNum = parseInt(caloriesBurned, 10);
    if (caloriesNum === undefined || caloriesNum < 0) {
      Alert.alert('Error', 'Please enter valid calories burned');
      return;
    }
    try {
      setSubmitting(true);
      await exerciseAPI.addLog({
        name: name.trim(),
        duration: durationNum,
        caloriesBurned: caloriesNum,
        exerciseType: exerciseType || 'cardio',
        date: selectedDate,
      });
      closeModal();
      loadData();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to log exercise');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    Alert.alert(
      'Delete Exercise',
      'Are you sure you want to remove this exercise?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await exerciseAPI.deleteLog(id);
              loadData();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete');
            }
          },
        },
      ]
    );
  };

  const renderRightActions = (item) => (
    <TouchableOpacity
      style={[styles.deleteAction, { backgroundColor: COLORS.error }]}
      onPress={() => handleDelete(item._id)}
      activeOpacity={0.8}
    >
      <Text style={styles.deleteActionText}>Delete</Text>
    </TouchableOpacity>
  );

  const renderLogItem = ({ item }) => (
    <Swipeable
      renderRightActions={() => renderRightActions(item)}
      friction={2}
      rightThreshold={40}
    >
      <Animated.View
        style={[
          styles.logItem,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.logItemContent}>
          <Text style={[styles.logItemName, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.logItemMeta}>
            <Text style={[styles.logItemCal, { color: COLORS.caloriesOut }]}>
              {item.caloriesBurned} cal
            </Text>
            <Text style={[styles.logItemDuration, { color: colors.textSecondary }]}>
              {item.duration} min
            </Text>
          </View>
        </View>
        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.exerciseType) + '30' }]}>
          <Text style={[styles.typeBadgeText, { color: getTypeColor(item.exerciseType) }]}>
            {item.exerciseType}
          </Text>
        </View>
      </Animated.View>
    </Swipeable>
  );

  const renderSearchItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.searchItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => openAddModal(item)}
      activeOpacity={0.7}
    >
      <Text style={[styles.searchItemName, { color: colors.text }]} numberOfLines={1}>
        {item.name}
      </Text>
      <View style={styles.searchItemMeta}>
        <Text style={[styles.searchItemCal, { color: colors.textSecondary }]}>
          ~{item.caloriesPer30Min} cal/30min
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.type) + '30' }]}>
          <Text style={[styles.typeBadgeText, { color: getTypeColor(item.type) }]}>
            {item.type}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const modalTranslateY = modalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [400, 0],
  });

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

      {/* Summary card */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: COLORS.caloriesOut }]}>
              {totals.caloriesBurned}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Calories</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{totals.duration}</Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Minutes</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{logs.length}</Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Exercises</Text>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabContainer, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'log' && styles.tabActive]}
          onPress={() => setActiveTab('log')}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'log' ? COLORS.primary : colors.textSecondary },
            ]}
          >
            Log
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'search' && styles.tabActive]}
          onPress={() => setActiveTab('search')}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'search' ? COLORS.primary : colors.textSecondary },
            ]}
          >
            Search
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'log' ? (
        <View style={styles.listContainer}>
          {loading ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : logs.length === 0 ? (
            <View style={styles.centerContent}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No exercises logged for this day
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
                Tap + to add your first exercise
              </Text>
            </View>
          ) : (
            <FlatList
              data={logs}
              keyExtractor={(item) => item._id}
              renderItem={renderLogItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      ) : (
        <View style={styles.searchContainer}>
          <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search exercises..."
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={handleSearchChange}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          {searching ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : searchResults.length === 0 && searchQuery.trim() ? (
            <View style={styles.centerContent}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No exercises found
              </Text>
            </View>
          ) : (
            <FlatList
              data={searchResults}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderSearchItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: COLORS.primary }]}
        onPress={() => openAddModal()}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Exercise Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardView}
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <Animated.View
                style={[
                  styles.modalContent,
                  {
                    backgroundColor: colors.surface,
                    transform: [{ translateY: modalTranslateY }],
                  },
                ]}
              >
                <Text style={[styles.modalTitle, { color: colors.text }]}>Log Exercise</Text>

                <View style={[styles.inputGroup, { borderColor: colors.border }]}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    Exercise Name
                  </Text>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="e.g. Running"
                    placeholderTextColor={colors.textTertiary}
                    value={formData.name}
                    onChangeText={(t) => setFormData((p) => ({ ...p, name: t }))}
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, styles.inputHalf, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      Duration (min)
                    </Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="30"
                      placeholderTextColor={colors.textTertiary}
                      value={formData.duration}
                      onChangeText={handleDurationChange}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={[styles.inputGroup, styles.inputHalf, { borderColor: colors.border }]}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      Calories Burned
                    </Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="200"
                      placeholderTextColor={colors.textTertiary}
                      value={formData.caloriesBurned}
                      onChangeText={(t) => setFormData((p) => ({ ...p, caloriesBurned: t }))}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginBottom: 8 }]}>
                  Exercise Type
                </Text>
                <View style={styles.typeRow}>
                  {EXERCISE_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeButton,
                        {
                          backgroundColor:
                            formData.exerciseType === type
                              ? COLORS.primary + '25'
                              : colors.surfaceAlt,
                          borderColor:
                            formData.exerciseType === type ? COLORS.primary : colors.border,
                        },
                      ]}
                      onPress={() =>
                        setFormData((p) => ({ ...p, exerciseType: type }))
                      }
                    >
                      <Text
                        style={[
                          styles.typeButtonText,
                          {
                            color: formData.exerciseType === type ? COLORS.primary : colors.textSecondary,
                          },
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.logButton, submitting && styles.logButtonDisabled]}
                  onPress={handleLogExercise}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.logButtonText}>Log Exercise</Text>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

function getTypeColor(type) {
  const map = {
    cardio: COLORS.error,
    strength: COLORS.info,
    flexibility: COLORS.accent,
    sports: COLORS.warning,
    other: COLORS.textSecondary,
  };
  return map[type] || COLORS.textSecondary;
}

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
  summaryCard: {
    marginHorizontal: SIZES.padding,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    borderWidth: 1,
    marginBottom: SIZES.padding,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
  },
  summaryLabel: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    borderRadius: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginHorizontal: SIZES.padding,
  },
  tab: {
    flex: 1,
    paddingVertical: SIZES.padding,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: SIZES.padding,
  },
  searchContainer: {
    flex: 1,
    paddingHorizontal: SIZES.padding,
  },
  listContent: {
    paddingVertical: SIZES.padding,
    paddingBottom: 80,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingLg,
  },
  emptyText: {
    fontSize: SIZES.base,
    ...FONTS.medium,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 4,
    textAlign: 'center',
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
  logItemContent: {
    flex: 1,
  },
  logItemName: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  logItemMeta: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  logItemCal: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  logItemDuration: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusSm,
    marginLeft: 8,
  },
  typeBadgeText: {
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
    textTransform: 'capitalize',
  },
  searchBar: {
    borderRadius: SIZES.radius,
    borderWidth: 1,
    paddingHorizontal: SIZES.padding,
    marginTop: SIZES.padding,
    marginBottom: SIZES.paddingSm,
  },
  searchInput: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    paddingVertical: 12,
  },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.paddingSm,
    borderWidth: 1,
  },
  searchItemName: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    flex: 1,
  },
  searchItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchItemCal: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
  deleteAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginBottom: 8,
    borderRadius: SIZES.radiusSm,
  },
  deleteActionText: {
    color: '#fff',
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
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
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    ...FONTS.medium,
    lineHeight: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalKeyboardView: {
    width: '100%',
  },
  modalContent: {
    borderTopLeftRadius: SIZES.radiusXl,
    borderTopRightRadius: SIZES.radiusXl,
    padding: SIZES.paddingLg,
    paddingBottom: SIZES.paddingLg + 24,
  },
  modalTitle: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
    marginBottom: SIZES.paddingLg,
  },
  inputGroup: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  inputHalf: {
    flex: 1,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SIZES.padding,
  },
  inputLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 4,
  },
  input: {
    fontSize: SIZES.base,
    ...FONTS.regular,
    paddingVertical: 4,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SIZES.paddingLg,
  },
  typeButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    textTransform: 'capitalize',
  },
  logButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: 16,
    alignItems: 'center',
  },
  logButtonDisabled: {
    opacity: 0.7,
  },
  logButtonText: {
    color: '#fff',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default ExerciseScreen;
