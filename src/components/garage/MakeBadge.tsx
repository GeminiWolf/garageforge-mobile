import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Vehicle } from '../../types/garage';
import { colors, fontFamily } from '../../theme';
import { makeBadge } from '../../utils/makeBadge';
import { Text } from '../common/Text';

type Props = { vehicle: Vehicle; size?: number };

/**
 * The make's initial on its own colour, so each make looks the same
 * everywhere and cars can be told apart at a glance.
 */
export function MakeBadge({ vehicle, size = 40 }: Props) {
  const { initial, color } = makeBadge(vehicle.make);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.42) }]}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  initials: { fontFamily: fontFamily.semibold, color: colors.text },
});
