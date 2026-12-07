const hasControlChars = (value: string): boolean => {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
};

/**
 * Returns `next` only when it is a same-origin relative path (prevents open redirects such as
 * `//evil.com`, `/\evil.com` or `https://evil.com`), otherwise `fallback`.
 */
export function safeNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (hasControlChars(next)) return fallback;
  return next;
}
