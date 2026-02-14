import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SIZES, FONTS } from '../utils/theme';

const StatCard = ({ label, value, color, backgroundColor, textColor, style }) => {
  return (
    <View style={[styles.container, backgroundColor && { backgroundColor }, style]}>
      <View style={[styles.iconBadge, { backgroundColor: color + '20' }]}>
        <View style={[styles.iconDot, { backgroundColor: color }]} />
      </View>
      <Text style={[styles.value, textColor && { color: textColor }]}>{value}</Text>
      <Text style={[styles.label, textColor && { color: textColor, opacity: 0.8 }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    minWidth: 100,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SIZES.paddingSm,
  },
  iconDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  value: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
    marginBottom: 2,
  },
  label: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    opacity: 0.8,
    textAlign: 'center',
  },
});

export default StatCard;
