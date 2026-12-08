import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUndoableDelete } from './use-undoable-delete';

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/components/ui/toast', () => ({ toast: toastMock, UNDO_DURATION: 10_000 }));

const messages = {
  deleted: (name: string) => `deleted ${name}`,
  restored: (name: string) => `restored ${name}`,
  undo: 'Undo',
};

function setup(overrides: Partial<Parameters<typeof useUndoableDelete>[0]> = {}) {
  const options = {
    remove: vi.fn().mockResolvedValue({ ok: true }),
    restore: vi.fn().mockResolvedValue({ ok: true }),
    onChange: vi.fn(),
    errorMessage: () => 'boom',
    messages,
    ...overrides,
  };
  const { result } = renderHook(() => useUndoableDelete(options));
  return { options, run: result.current };
}

describe('useUndoableDelete', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deletes, refreshes and offers a 10s undo that restores', async () => {
    const { options, run } = setup();
    let ok = false;
    await act(async () => {
      ok = await run({ id: 'd1', name: 'Phở' });
    });
    expect(ok).toBe(true);
    expect(options.remove).toHaveBeenCalledWith('d1');
    expect(options.onChange).toHaveBeenCalledTimes(1);
    const [message, toastOptions] = toastMock.success.mock.calls[0] as [
      string,
      { duration: number; action: { label: string; onClick: () => void } },
    ];
    expect(message).toBe('deleted Phở');
    expect(toastOptions.duration).toBe(10_000);
    expect(toastOptions.action.label).toBe('Undo');

    await act(async () => {
      toastOptions.action.onClick();
      await Promise.resolve();
    });
    expect(options.restore).toHaveBeenCalledWith('d1');
    expect(options.onChange).toHaveBeenCalledTimes(2);
    expect(toastMock.success).toHaveBeenLastCalledWith('restored Phở');
  });

  it('reports a failed delete without offering undo', async () => {
    const { options, run } = setup({ remove: vi.fn().mockRejectedValue(new Error('x')) });
    let ok = true;
    await act(async () => {
      ok = await run({ id: 'd1', name: 'Phở' });
    });
    expect(ok).toBe(false);
    expect(toastMock.error).toHaveBeenCalledWith('boom');
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(options.onChange).not.toHaveBeenCalled();
  });

  it('reports a failed restore', async () => {
    const { run } = setup({ restore: vi.fn().mockRejectedValue(new Error('x')) });
    await act(async () => {
      await run({ id: 'd1', name: 'Phở' });
    });
    const toastOptions = toastMock.success.mock.calls[0]?.[1] as {
      action: { onClick: () => void };
    };
    await act(async () => {
      toastOptions.action.onClick();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(toastMock.error).toHaveBeenCalledWith('boom');
  });
});
