import { describe, expect, it } from 'vitest';
import { noteKeys, noteLabel, notesFromKeys, roundTone } from './note-presets';

describe('QR note presets', () => {
  it('round-trips preset keys through stored Vietnamese labels', () => {
    const notes = notesFromKeys(['less_ice', 'not_spicy']);
    expect(notes).toEqual(['Không cay', 'Ít đá']);
    expect(noteKeys(notes)).toEqual(['not_spicy', 'less_ice']);
  });

  it('localises stored notes and keeps free text', () => {
    expect(noteLabel('Không cay', 'en')).toBe('Not spicy');
    expect(noteLabel('Không cay', 'vi')).toBe('Không cay');
    expect(noteLabel('Dị ứng tôm', 'en')).toBe('Dị ứng tôm');
  });

  it('maps order status to round tone', () => {
    expect(roundTone('SERVED')).toBe('success');
    expect(roundTone('COOKING')).toBe('warning');
    expect(roundTone('PENDING')).toBe('neutral');
  });
});
