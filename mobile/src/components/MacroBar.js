import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { COLORS, SIZES, FONTS } from '../utils/theme';

const MacroBar = ({
  label,
  current = 0,
  target = 100,
  color = COLORS.primary,
  unit = 'g',
}) => {
  const animatedWidth = useRef(new Animated.Value(0)).current;

  const progress = target > 0 ? Math.min(100, (current / target) * 100) : 0;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: progress,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const barWidth = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          <Text style={[styles.current, { color }]}>{current}</Text>
          <Text style={styles.separator}> / </Text>
          <Text style={styles.target}>{target} {unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: color,
              width: barWidth,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SIZES.paddingSm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    ...FONTS.medium,
  },
  values: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  current: {
    ...FONTS.semiBold,
  },
  separator: {
    color: COLORS.textTertiary,
  },
  target: {
    color: COLORS.textSecondary,
  },
  track: {
    height: 6,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: SIZES.radiusFull,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: SIZES.radiusFull,
  },
});

export default MacroBar;
