'use client';

import { KITCHEN_ROLES, MANAGEMENT_ROLES, type User } from '@servo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { ROLE_TONE } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/toast';
import { useErrorMessage } from '@/core/errors';
import { Link, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { authApi } from '../api/auth-api';
import { useCurrentUser } from '../hooks/use-current-user';

const itemClass =
  'flex cursor-pointer select-none items-center rounded-thumb px-3 py-2.5 text-body-sm font-semibold outline-none data-highlighted:bg-surface-2';

export interface UserMenuProps {
  user: User;
  /** `card` = admin sidebar card (avatar + name + role · shift), `pill` = compact header button. */
  variant?: 'card' | 'pill';
}

/** Account dropdown: links by role + sign out. */
export function UserMenu({ user, variant = 'pill' }: UserMenuProps) {
  const t = useTranslations('auth.userMenu');
  const tEnums = useTranslations('enums');
  const tAdmin = useTranslations('admin');
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [pending, setPending] = useState(false);

  const logout = async () => {
    setPending(true);
    try {
      await authApi.logout();
      queryClient.clear();
      toast.success(t('loggedOut'));
      router.replace('/');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const roleLine = user.shift
    ? tAdmin('roleShift', {
        role: tEnums(`role.${user.role}`),
        shift: tEnums(`shift.${user.shift}`),
      })
    : tEnums(`role.${user.role}`);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t('label', { name: user.name })}
        className={cn(
          'focus-ring flex items-center text-left',
          variant === 'card'
            ? 'w-full gap-2.5 rounded-tile bg-surface-1 p-3'
            : cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'gap-2 py-1.5 pl-1.5'),
        )}
      >
        <Avatar
          name={user.name}
          size="sm"
          tone={variant === 'card' ? 'light' : ROLE_TONE[user.role]}
        />
        {variant === 'card' ? (
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-label font-semibold">{user.name}</span>
            <span className="truncate text-micro text-secondary">{roleLine}</span>
          </span>
        ) : (
          <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
        )}
        {pending ? <Spinner /> : <ChevronDown aria-hidden className="size-4 text-secondary" />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-52 rounded-field bg-surface-1 p-1.5 text-primary shadow-float animate-sw-pop"
        >
          <DropdownMenu.Label className="px-3 pt-2 pb-1 text-caption text-secondary">
            {user.email}
          </DropdownMenu.Label>
          <DropdownMenu.Item asChild className={itemClass}>
            <Link href="/account">{t('account')}</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={itemClass}>
            <Link href="/notifications">{t('notifications')}</Link>
          </DropdownMenu.Item>
          {MANAGEMENT_ROLES.includes(user.role) ? (
            <DropdownMenu.Item asChild className={itemClass}>
              <Link href="/admin">{t('admin')}</Link>
            </DropdownMenu.Item>
          ) : null}
          {KITCHEN_ROLES.includes(user.role) ? (
            <DropdownMenu.Item asChild className={itemClass}>
              <Link href="/admin/kitchen">{t('kitchen')}</Link>
            </DropdownMenu.Item>
          ) : null}
          <DropdownMenu.Separator className="my-1 h-px bg-surface-3" />
          <DropdownMenu.Item
            className={cn(itemClass, 'text-danger')}
            disabled={pending}
            onSelect={() => {
              void logout();
            }}
          >
            {t('logout')}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export interface AccountButtonProps {
  /** Rendered before the user menu only when signed in (notification bell). */
  bell?: ReactNode;
}

/** Header slot: user menu when signed in, otherwise a "Đăng nhập" pill. Client-side session. */
export function AccountButton({ bell }: AccountButtonProps = {}) {
  const t = useTranslations('nav');
  const { data: user, isPending } = useCurrentUser();
  if (isPending)
    return <span aria-hidden className="size-9 animate-sw-skeleton rounded-pill bg-surface-1" />;
  if (!user) {
    return (
      <Link href="/login" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        {t('login')}
      </Link>
    );
  }
  if (!bell) return <UserMenu user={user} />;
  return (
    <span className="flex items-center gap-2">
      {bell}
      <UserMenu user={user} />
    </span>
  );
}
