import { NotificationChannel, NotificationType } from '@servo/contracts';

export const PREF_TYPES = Object.values(NotificationType);
export const PREF_CHANNELS = Object.values(NotificationChannel);
export type PrefType = (typeof PREF_TYPES)[number];
export type PrefChannel = (typeof PREF_CHANNELS)[number];
export type PrefMatrix = Record<PrefType, Record<PrefChannel, boolean>>;

/** API item (channels may be partial; generated DTOs type it as a string record). */
export interface PrefItem {
  type: string;
  channels: Partial<Record<string, boolean>>;
}

/** Full type × channel grid; anything the API omits defaults to on (opt-out model). */
export function toMatrix(items: readonly PrefItem[]): PrefMatrix {
  const matrix = {} as PrefMatrix;
  for (const type of PREF_TYPES) {
    const channels: Partial<Record<string, boolean>> =
      items.find((i) => i.type === type)?.channels ?? {};
    matrix[type] = {} as Record<PrefChannel, boolean>;
    for (const channel of PREF_CHANNELS) matrix[type][channel] = channels[channel] ?? true;
  }
  return matrix;
}

/** Immutable single-cell toggle. */
export function toggleCell(matrix: PrefMatrix, type: PrefType, channel: PrefChannel): PrefMatrix {
  return { ...matrix, [type]: { ...matrix[type], [channel]: !matrix[type][channel] } };
}

/** Back to the API shape (`PUT /notifications/prefs`). */
export function toItems(
  matrix: PrefMatrix,
): { type: PrefType; channels: Record<PrefChannel, boolean> }[] {
  return PREF_TYPES.map((type) => ({ type, channels: { ...matrix[type] } }));
}
