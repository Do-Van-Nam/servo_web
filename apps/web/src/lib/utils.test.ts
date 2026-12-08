import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('keeps a token text colour next to a token font size', () => {
    expect(cn('bg-inverse text-on-inverse', 'text-body')).toBe(
      'bg-inverse text-on-inverse text-body',
    );
  });

  it('still resolves conflicts within the same token group', () => {
    expect(cn('text-label', 'text-body')).toBe('text-body');
    expect(cn('text-primary', 'text-secondary')).toBe('text-secondary');
    expect(cn('rounded-pill', 'rounded-card')).toBe('rounded-card');
    expect(cn('tracking-label', 'tracking-tight')).toBe('tracking-tight');
  });
});
