import React from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { CurrencyCode, TrackedPart } from '../../types';
import { colors, spacing, tabularNums } from '../../theme';
import { formatMoney } from '../../utils/formatMoney';
import { partPrice } from '../../utils/partEstimate';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  statusTone,
} from '../../utils/partStatus';
import { StatusPill } from '../common/StatusPill';
import { Text } from '../common/Text';
import { StatusAdvanceButton } from './StatusAdvanceButton';

type Props = {
  part: TrackedPart;
  currency: CurrencyCode;
  onPress: () => void;
  /** Shows the step control at the start of the row; tapping it moves the part on a step. */
  onAdvance?: () => void;
  /** Thin line under the row (off for the last row in a panel). */
  divider?: boolean;
};

const STACK_FONT_SCALE = 1.3;

export function TrackedPartRow({
  part,
  currency,
  onPress,
  onAdvance,
  divider = true,
}: Props) {
  const price = partPrice(part);
  const cost = price ? formatMoney(price.amount, currency) : 'No price';
  const installed = part.status === 'installed';
  const urgent = part.priority === 'urgent' && !installed;
  const statusLabel = STATUS_LABELS[part.status];
  // At large text sizes the price moves under the status so the name keeps
  // the full width.
  const stacked = useWindowDimensions().fontScale > STACK_FONT_SCALE;
  const costText = (
    <Text
      weight="medium"
      tone={installed ? 'dim' : price ? 'default' : 'muted'}
      style={[tabularNums, !stacked && styles.cost]}
    >
      {cost}
    </Text>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        part.name,
        part.partNumber ? `part number ${part.partNumber}` : null,
        `${PRIORITY_LABELS[part.priority]} priority`,
        statusLabel,
        price ? `${price.paid ? 'paid' : 'estimated'} ${cost}` : 'no price yet',
      ]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [
        styles.row,
        divider && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      {onAdvance ? (
        <StatusAdvanceButton
          partName={part.name}
          status={part.status}
          onAdvance={onAdvance}
        />
      ) : null}
      <View style={styles.body}>
        <Text
          weight="medium"
          strike={installed}
          tone={installed ? 'dim' : 'default'}
          style={styles.name}
        >
          {part.name}
        </Text>
        <View style={styles.pills}>
          {urgent ? <StatusPill tone="danger" label="Urgent" /> : null}
          <StatusPill tone={statusTone(part.status)} label={statusLabel} />
        </View>
        {part.partNumber ? (
          <Text size="md" tone="muted" numberOfLines={1}>
            Part no.{' '}
            <Text mono size="md" tone="muted">
              {part.partNumber}
            </Text>
          </Text>
        ) : null}
        {stacked ? costText : null}
      </View>
      {stacked ? null : costText}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  pressed: { opacity: 0.72 },
  body: { flex: 1, minWidth: 0, gap: 6 },
  name: { fontSize: 16, lineHeight: 22 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cost: { maxWidth: 110, textAlign: 'right', marginLeft: spacing.xs },
});
