import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import vi from '../../messages/vi.json';

function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value };
  if (value === null || typeof value !== 'object') return {};
  return Object.entries(value).reduce<Record<string, string>>(
    (acc, [key, child]) => ({ ...acc, ...flatten(child, prefix ? `${prefix}.${key}` : key) }),
    {},
  );
}

/** Top-level ICU arguments (`{name}`, `{count, plural, …}`) used by a message. */
function argumentsOf(message: string): string[] {
  const names = new Set<string>();
  let depth = 0;
  for (let i = 0; i < message.length; i += 1) {
    const ch = message[i];
    if (ch === '{') {
      if (depth === 0) {
        const match = /^\{\s*([A-Za-z_]\w*)/.exec(message.slice(i));
        if (match?.[1]) names.add(match[1]);
      }
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
    }
  }
  return [...names].sort();
}

const viFlat = flatten(vi);
const enFlat = flatten(en);

describe('message catalogs', () => {
  it('vi and en have the same keys', () => {
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(viFlat).sort());
  });

  it('every message is non-empty and uses the same arguments in both locales', () => {
    for (const [key, viMessage] of Object.entries(viFlat)) {
      const enMessage = enFlat[key] ?? '';
      expect(viMessage.trim(), `vi:${key}`).not.toBe('');
      expect(enMessage.trim(), `en:${key}`).not.toBe('');
      expect(argumentsOf(enMessage), key).toEqual(argumentsOf(viMessage));
    }
  });
});
