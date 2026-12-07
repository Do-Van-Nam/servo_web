'use client';

import { type Role } from '@servo/contracts';
import {
  BarChart3,
  ChefHat,
  CircleDot,
  LayoutGrid,
  type LucideIcon,
  Rows3,
  Users,
} from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { LocaleToggle } from '@/components/ui/locale-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export type AdminSection = 'dashboard' | 'reports' | 'menu' | 'staff' | 'tables' | 'kitchen';

interface NavItem {
  key: AdminSection;
  href: string;
  icon: LucideIcon;
  roles: readonly Role[];
}

const MANAGEMENT: readonly Role[] = ['MANAGER', 'ADMIN'];

export const ADMIN_NAV: readonly NavItem[] = [
  { key: 'dashboard', href: '/admin', icon: LayoutGrid, roles: MANAGEMENT },
  { key: 'reports', href: '/admin/reports', icon: BarChart3, roles: MANAGEMENT },
  { key: 'menu', href: '/admin/menu', icon: CircleDot, roles: MANAGEMENT },
  { key: 'staff', href: '/admin/staff', icon: Users, roles: MANAGEMENT },
  { key: 'tables', href: '/admin/tables', icon: Rows3, roles: MANAGEMENT },
  { key: 'kitchen', href: '/admin/kitchen', icon: ChefHat, roles: ['CHEF', ...MANAGEMENT] },
];

export function sectionOf(pathname: string): AdminSection {
  const match = [...ADMIN_NAV]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return match?.key ?? 'dashboard';
}

export interface AdminShellProps {
  role: Role;
  /** Card at the bottom of the sidebar (user menu). */
  userSlot?: ReactNode;
  /** Compact user menu shown at the end of the horizontal nav below 900px. */
  compactUserSlot?: ReactNode;
  /** Header actions before the theme/lang toggles (notification bell). */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Admin frame: 240px sidebar from 900px (`wide:`), horizontal pill nav below it;
 * header with the section title and today's date. Only sections allowed for `role` show.
 */
export function AdminShell({
  role,
  userSlot,
  compactUserSlot,
  actions,
  children,
}: AdminShellProps) {
  const t = useTranslations('admin');
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const pathname = usePathname();
  const current = sectionOf(pathname);
  const items = ADMIN_NAV.filter((item) => item.roles.includes(role));

  const navLink = (item: NavItem, compact: boolean) => {
    const active = item.key === current;
    const Icon = item.icon;
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'focus-ring flex items-center font-semibold transition-colors',
          compact
            ? 'gap-2 whitespace-nowrap rounded-pill px-3.5 py-2.5 text-ui'
            : 'gap-3 rounded-tile px-3.5 py-3.25 text-body-sm',
          active ? 'bg-accent-soft text-primary' : 'text-secondary hover:text-primary',
        )}
      >
        <Icon aria-hidden strokeWidth={1.8} className={compact ? 'size-4.5' : 'size-5.5'} />
        <span>{t(`nav.${item.key}`)}</span>
      </Link>
    );
  };

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-5.5 border-r border-subtle bg-sidebar px-3.5 py-5.5 wide:flex">
        <div className="flex flex-col gap-0.5 px-2">
          <div className="text-sheet font-extrabold tracking-tight">Servo</div>
          <div className="text-caption text-secondary">{t('sub')}</div>
        </div>
        <nav aria-label={t('navLabel')} className="flex flex-col gap-1">
          {items.map((item) => navLink(item, false))}
        </nav>
        {userSlot ? <div className="mt-auto">{userSlot}</div> : null}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-6 py-4.5">
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
            <h1 className="m-0 truncate text-title">{t(`titles.${current}`)}</h1>
            <div className="truncate text-label text-secondary">
              {format.dateTime(now, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </header>
        <nav
          aria-label={t('navLabel')}
          className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-subtle px-4 py-3 wide:hidden"
        >
          {items.map((item) => navLink(item, true))}
          {compactUserSlot ? <div className="ml-auto shrink-0">{compactUserSlot}</div> : null}
        </nav>
        <main id="main" className="flex w-full max-w-admin flex-col gap-4 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
