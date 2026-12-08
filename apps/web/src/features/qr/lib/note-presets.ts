import { type Locale, ORDER_NOTE_PRESETS, type OrderStatus } from '@servo/contracts';

export type NotePresetKey = (typeof ORDER_NOTE_PRESETS)[number]['key'];

/**
 * Quick notes are stored on the order line as the preset's Vietnamese label (what the
 * kitchen reads). Display maps a stored note back to the viewer's locale; free text stays as is.
 */
export function noteLabel(note: string, locale: Locale): string {
  const preset = ORDER_NOTE_PRESETS.find((p) => p.vi === note || p.en === note || p.key === note);
  return preset ? preset[locale] : note;
}

/** Preset keys currently set on a cart line (ignores free text). */
export function noteKeys(notes: readonly string[]): NotePresetKey[] {
  return ORDER_NOTE_PRESETS.filter((p) => notes.includes(p.vi)).map((p) => p.key);
}

/** Stored notes for a set of preset keys, in preset order. */
export function notesFromKeys(keys: readonly string[]): string[] {
  return ORDER_NOTE_PRESETS.filter((p) => keys.includes(p.key)).map((p) => p.vi);
}

/** Border tone of a round card: served → success, cooking → warning, otherwise neutral. */
export function roundTone(status: OrderStatus): 'success' | 'warning' | 'neutral' {
  if (status === 'SERVED') return 'success';
  if (status === 'COOKING' || status === 'READY') return 'warning';
  return 'neutral';
}
