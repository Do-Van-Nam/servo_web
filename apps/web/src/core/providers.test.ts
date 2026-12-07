import { ApiError } from '@servo/api-client';
import { describe, expect, it } from 'vitest';
import { shouldRetry } from './providers';

describe('shouldRetry', () => {
  it('retries network, 429 and 5xx errors up to twice', () => {
    expect(shouldRetry(0, ApiError.network(new Error('offline')))).toBe(true);
    expect(shouldRetry(0, new ApiError(429, null))).toBe(true);
    expect(shouldRetry(1, new ApiError(503, null))).toBe(true);
    expect(shouldRetry(2, new ApiError(503, null))).toBe(false);
  });
  it('never retries other 4xx errors', () => {
    expect(shouldRetry(0, new ApiError(400, null))).toBe(false);
    expect(shouldRetry(0, new ApiError(404, null))).toBe(false);
  });
});
