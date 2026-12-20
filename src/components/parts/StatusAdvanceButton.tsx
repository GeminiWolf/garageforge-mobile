import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Check } from 'lucide-react-native';
import type { PartStatus } from '../../types';
import { colors } from '../../theme';
import {
  STATUS_LABELS,
  STATUS_ORDER,
  nextStatus,
} from '../../utils/partStatus';

type Props = {
  partName: string;
  status: PartStatus;
  onAdvance: () => void;
};

const SIZE = 28;
const STROKE = 3;
const SEGMENTS = STATUS_ORDER.length - 1;
/** Degrees left empty between segments. */
const GAP = 24;

function arc(index: number): string {
  const r = (SIZE - STROKE) / 2;
  const c = SIZE / 2;
  const sweep = 360 / SEGMENTS;
  const start = index * sweep + GAP / 2 - 90;
  const end = (index + 1) * sweep - GAP / 2 - 90;
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${c + r * Math.cos(rad)} ${c + r * Math.sin(rad)}`;
  };
  return `M ${point(start)} A ${r} ${r} 0 0 1 ${point(end)}`;
}

/**
 * Shows how far a part has got (one ring segment per step past To source,
 * in the status colour)
 * and moves it one step forward when tapped.
 */
export function StatusAdvanceButton({ partName, status, onAdvance }: Props) {
  const step = STATUS_ORDER.indexOf(status);
  const installed = status === 'installed';
  const next = STATUS_LABELS[nextStatus(status)];

  return (
    <Pressable
      onPress={onAdvance}
      accessibilityRole="button"
      accessibilityLabel={`${partName}: ${STATUS_LABELS[status]}`}
      accessibilityHint={
        installed ? `Moves it back to ${next}` : `Moves it to ${next}`
      }
      // 28px mark, 48px touch area.
      hitSlop={10}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      {installed ? (
        <View style={styles.done}>
          <Check size={18} color={colors.bg} strokeWidth={3} />
        </View>
      ) : (
        <Svg width={SIZE} height={SIZE}>
          {Array.from({ length: SEGMENTS }, (_, index) => (
            <Path
              key={index}
              d={arc(index)}
              stroke={index < step ? colors[status] : colors.borderStrong}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </Svg>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { width: SIZE, height: SIZE },
  pressed: { opacity: 0.6 },
  done: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
