'use client';

import { useCallback } from 'react';
import { toast, UNDO_DURATION } from '@/components/ui/toast';

export interface UndoableDeleteOptions {
  /** Soft-deletes the item (API `DELETE /:id`). */
  remove: (id: string) => Promise<unknown>;
  /** Restores it (API `POST /:id/restore`). */
  restore: (id: string) => Promise<unknown>;
  /** Called after delete and after restore (invalidate / refetch the list). */
  onChange?: () => void;
  /** Turns an error into a translated message. */
  errorMessage: (error: unknown) => string;
  messages: {
    deleted: (name: string) => string;
    restored: (name: string) => string;
    undo: string;
  };
}

/**
 * Delete with a 10-second "Hoàn tác" toast (D16): the item is soft-deleted immediately and the
 * toast action restores it. Components stay API-free — callers pass the remove/restore calls.
 */
export function useUndoableDelete({
  remove,
  restore,
  onChange,
  errorMessage,
  messages,
}: UndoableDeleteOptions) {
  return useCallback(
    async (item: { id: string; name: string }): Promise<boolean> => {
      try {
        await remove(item.id);
      } catch (error) {
        toast.error(errorMessage(error));
        return false;
      }
      onChange?.();
      toast.success(messages.deleted(item.name), {
        duration: UNDO_DURATION,
        action: {
          label: messages.undo,
          onClick: () => {
            restore(item.id)
              .then(() => {
                onChange?.();
                toast.success(messages.restored(item.name));
              })
              .catch((error: unknown) => {
                toast.error(errorMessage(error));
              });
          },
        },
      });
      return true;
    },
    [remove, restore, onChange, errorMessage, messages],
  );
}
