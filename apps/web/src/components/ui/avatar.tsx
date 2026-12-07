import { initials } from '@servo/contracts';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { type BadgeTone } from './badge';

const avatarVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center rounded-pill font-extrabold',
  {
    variants: {
      size: { sm: 'size-8.5 text-caption', md: 'size-10 text-label', lg: 'size-14 text-body' },
      tone: {
        neutral: 'bg-surface-3 text-secondary',
        muted: 'bg-surface-2 text-secondary',
        accent: 'bg-accent-soft text-accent-text',
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        pink: 'bg-pink-soft text-pink',
        'danger-solid': 'bg-danger-solid text-on-danger',
        light: 'bg-accent-light text-on-accent-light',
      },
    },
    defaultVariants: { size: 'md', tone: 'light' },
  },
);

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  name: string;
  className?: string;
  tone?: BadgeTone | 'light';
}

/** Initials avatar (`PH` for "Phạm Hà"), coloured per role like the staff table. */
export function Avatar({ name, size, tone, className }: AvatarProps) {
  return (
    <span aria-hidden className={cn(avatarVariants({ size, tone }), className)}>
      {initials(name)}
    </span>
  );
}
