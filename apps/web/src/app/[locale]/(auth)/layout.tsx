import { LocaleToggle } from '@/components/ui/locale-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link } from '@/i18n/navigation';

/** Auth pages: hero gradient background, compact header, centered card. */
export default function AuthLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <div className="flex min-h-dvh flex-col bg-hero-auth">
      <header className="mx-auto flex w-full max-w-site flex-wrap items-center justify-between gap-3 px-6 py-3.5">
        <Link href="/" className="focus-ring flex items-baseline gap-2 rounded-xs">
          <span className="text-title">Servo</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleToggle />
        </div>
      </header>
      <main
        id="main"
        className="flex flex-1 items-start justify-center px-4 pt-6 pb-16 sm:items-center sm:pt-0"
      >
        {children}
      </main>
    </div>
  );
}
