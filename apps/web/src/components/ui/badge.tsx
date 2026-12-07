'use client';

import {
  type OrderStatus,
  type ReservationStatus,
  type Role,
  type TableStatus,
} from '@servo/contracts';
import { cva, type VariantProps } from 'class-variance-authority';
import { useTranslations } from 'next-intl';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center justify-self-start whitespace-nowrap rounded-pill font-bold',
  {
    variants: {
      tone: {
        neutral: 'bg-surface-3 text-secondary',
        muted: 'bg-surface-2 text-secondary',
        accent: 'bg-accent-soft text-accent-text',
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        pink: 'bg-pink-soft text-pink',
        'danger-solid': 'bg-danger-solid text-on-danger',
      },
      size: {
        xs: 'px-2.5 py-1.25 text-micro font-extrabold',
        sm: 'px-3 py-1.5 text-caption',
        md: 'px-3 py-2 text-label',
        lg: 'px-3.5 py-2 text-ui',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'sm' },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function Badge({
  className,
  tone,
  size,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, size }), className)} {...props} />;
}

/** Colour of each status, straight from the design (`ORDER_ST`, `TABLE_ST`, `ROLES`). */
export const ORDER_STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  PENDING: 'neutral',
  COOKING: 'warning',
  READY: 'success',
  SERVED: 'success',
  CANCELLED: 'danger',
};
export const TABLE_STATUS_TONE: Record<TableStatus, BadgeTone> = {
  FREE: 'success',
  SERVING: 'warning',
  BILLING: 'pink',
};
export const ROLE_TONE: Record<Role, BadgeTone> = {
  CUSTOMER: 'muted',
  WAITER: 'accent',
  CHEF: 'warning',
  MANAGER: 'pink',
  ADMIN: 'pink',
};
export const RESERVATION_STATUS_TONE: Record<ReservationStatus, BadgeTone> = {
  CONFIRMED: 'accent',
  SEATED: 'success',
  CANCELLED: 'danger',
  NO_SHOW: 'neutral',
};

type StatusChipProps = Omit<ComponentProps<'span'>, 'children'> &
  Pick<VariantProps<typeof badgeVariants>, 'size'> &
  (
    | { kind: 'order'; status: OrderStatus }
    | { kind: 'table'; status: TableStatus }
    | { kind: 'role'; status: Role }
    | { kind: 'reservation'; status: ReservationStatus }
  );

/** Localized, colour-coded chip for order / table / role / reservation statuses. */
export function StatusChip(props: StatusChipProps) {
  const t = useTranslations('enums');
  const { kind, status, size, className, ...rest } = props;
  let tone: BadgeTone;
  let label: string;
  switch (props.kind) {
    case 'order':
      tone = ORDER_STATUS_TONE[props.status];
      label = t(`orderStatus.${props.status}`);
      break;
    case 'table':
      tone = TABLE_STATUS_TONE[props.status];
      label = t(`tableStatus.${props.status}`);
      break;
    case 'role':
      tone = ROLE_TONE[props.status];
      label = t(`role.${props.status}`);
      break;
    case 'reservation':
      tone = RESERVATION_STATUS_TONE[props.status];
      label = t(`reservationStatus.${props.status}`);
      break;
  }
  return (
    <Badge
      tone={tone}
      size={size}
      className={className}
      data-kind={kind}
      data-status={status}
      {...rest}
    >
      {label}
    </Badge>
  );
}
