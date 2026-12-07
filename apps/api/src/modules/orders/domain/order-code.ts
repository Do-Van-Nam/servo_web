/** Parses a human order code (`1042`, `W1051`) into its number. */
export function parseOrderCode(code: string): { number: number; web: boolean } | null {
  const match = /^(W?)(\d{1,9})$/i.exec(code.trim());
  if (!match?.[2]) return null;
  return { number: Number(match[2]), web: match[1] !== '' };
}
