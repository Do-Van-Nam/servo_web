'use client';

import { PaymentMethod } from '@servo/contracts';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

const METHODS = [
  PaymentMethod.CASH,
  PaymentMethod.BANK_QR,
  PaymentMethod.CARD,
  PaymentMethod.EWALLET,
] as const;

/** 4 payment tiles (radio group). Cash reads "Thanh toán tại quầy" for pickup. */
export function PayMethodPicker({
  value,
  onChange,
  pickup,
  labelId,
  invalid,
}: {
  value: PaymentMethod | undefined;
  onChange: (method: PaymentMethod) => void;
  pickup: boolean;
  labelId: string;
  invalid?: boolean;
}) {
  const t = useTranslations('cart.payOptions');
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      aria-invalid={invalid || undefined}
      className="grid gap-2.5 grid-fit-42"
    >
      {METHODS.map((method) => {
        const selected = value === method;
        return (
          <button
            key={method}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              onChange(method);
            }}
            className={cn(
              'focus-ring flex flex-col gap-1 rounded-row border-[1.5px] px-4 py-3.5 text-left transition-colors duration-150',
              selected
                ? 'border-accent-strong bg-accent-soft'
                : 'border-transparent bg-surface-2 hover:bg-surface-3',
            )}
          >
            <span className="text-body-sm font-bold">
              {t(pickup ? `${method}.titlePickup` : `${method}.title`)}
            </span>
            <span className="text-caption text-secondary">{t(`${method}.sub`)}</span>
          </button>
        );
      })}
    </div>
  );
}
