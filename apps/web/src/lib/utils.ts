import { colorsDark, fontSize, letterSpacing, radius, themes } from '@servo/design-tokens';
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge only knows Tailwind's default scale, so without this it reads `text-on-inverse`
 * as a font size and drops it next to `text-body`. Teach it the design-token names.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: Object.keys(colorsDark),
      text: Object.keys(fontSize),
      tracking: Object.keys(letterSpacing),
      radius: Object.keys(radius),
      shadow: Object.keys(themes.dark.shadow),
    },
  },
});

/** Merges conditional class names and resolves Tailwind conflicts (last one wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
