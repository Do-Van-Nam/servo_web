'use client';

import { Check, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { type ReactNode } from 'react';
import { toast as sonner, Toaster as SonnerToaster } from 'sonner';
import { cn } from '@/lib/utils';

/** Design: 3.2 s for confirmations; undo toasts stay 10 s (D16). */
const DEFAULT_DURATION = 3_200;
export const UNDO_DURATION = 10_000;

type Tone = 'success' | 'error' | 'info';

export interface ToastOptions {
  /** Optional action, e.g. `{ label: t('common.undo'), onClick: restore }`. */
  action?: { label: string; onClick: () => void };
  duration?: number;
  id?: string | number;
}

function ToastCard({
  id,
  tone,
  message,
  action,
}: {
  id: string | number;
  tone: Tone;
  message: ReactNode;
  action?: ToastOptions['action'];
}) {
  return (
    <div
      className={cn(
        'pointer-events-auto flex w-max max-w-[calc(100vw-32px)] items-center gap-3 rounded-panel border-[1.5px] bg-surface-1 py-3 pr-4.5 pl-3 text-primary shadow-float animate-sw-toast',
        tone === 'success' && 'border-success-solid',
        tone === 'error' && 'border-danger-solid',
        tone === 'info' && 'border-accent-strong',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-pill',
          tone === 'success' && 'bg-success-solid text-on-success',
          tone === 'error' && 'bg-danger-solid text-on-danger',
          tone === 'info' && 'bg-accent text-on-accent',
        )}
      >
        {tone === 'error' ? (
          <X className="size-4" strokeWidth={3} />
        ) : (
          <Check className="size-4" strokeWidth={3} />
        )}
      </span>
      <div className="text-body-sm font-semibold">{message}</div>
      {action ? (
        <button
          type="button"
          className="focus-ring ml-1 rounded-pill bg-surface-2 px-3.5 py-2 text-label font-bold text-primary"
          onClick={() => {
            action.onClick();
            sonner.dismiss(id);
          }}
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

function show(tone: Tone, message: ReactNode, options: ToastOptions = {}): string | number {
  return sonner.custom(
    (id) => <ToastCard id={id} tone={tone} message={message} action={options.action} />,
    {
      duration: options.duration ?? (options.action ? UNDO_DURATION : DEFAULT_DURATION),
      ...(options.id !== undefined ? { id: options.id } : {}),
    },
  );
}

/** Imperative toasts styled like the design (green border + tick). */
export const toast = {
  success: (message: ReactNode, options?: ToastOptions) => show('success', message, options),
  error: (message: ReactNode, options?: ToastOptions) => show('error', message, options),
  info: (message: ReactNode, options?: ToastOptions) => show('info', message, options),
  dismiss: (id?: string | number) => sonner.dismiss(id),
};

/** Mount once (root layout). Bottom-centre stack like the prototype. */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <SonnerToaster
      position="bottom-center"
      theme={resolvedTheme === 'light' ? 'light' : 'dark'}
      offset={24}
      gap={10}
      toastOptions={{ unstyled: true }}
    />
  );
}
