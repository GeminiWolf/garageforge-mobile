import type { PartPriority, PartStatus } from '../types/garage';

export const STATUS_ORDER: PartStatus[] = [
  'needed',
  'sourcing',
  'ordered',
  'installed',
];

export const STATUS_LABELS: Record<PartStatus, string> = {
  needed: 'To source',
  sourcing: 'Sourcing',
  ordered: 'Awaiting delivery',
  installed: 'Installed',
};

/**
 * The step a part moves to from the row control: one step forward, and
 * Installed steps back to Awaiting delivery so a mistaken tap is easy to undo.
 */
export function nextStatus(status: PartStatus): PartStatus {
  if (status === 'installed') {
    return 'ordered';
  }
  return STATUS_ORDER[STATUS_ORDER.indexOf(status) + 1];
}

export const PRIORITY_LABELS: Record<PartPriority, string> = {
  urgent: 'Urgent',
  soon: 'Soon',
  someday: 'Someday',
};

export type PillTone = 'danger' | 'warning' | 'accent' | 'neutral' | 'info';

/** Pill colour for each status, matching its ring and stepper colour. */
const STATUS_TONES: Record<PartStatus, PillTone> = {
  needed: 'neutral',
  sourcing: 'info',
  ordered: 'warning',
  installed: 'accent',
};

export function statusTone(status: PartStatus): PillTone {
  return STATUS_TONES[status];
}
