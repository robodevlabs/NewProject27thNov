import * as React from 'react';
import { BookOpen, GitFork, Home, UserPlus } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';
import { cn } from '@/lib/utils/cn';

interface PublicNavbarProps {
  currentPath: string;
}

export function PublicNavbar({ currentPath }: PublicNavbarProps) {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = React.useState(false);
  const [activePath, setActivePath] = React.useState(currentPath);

  React.useEffect(() => {
    setActivePath(currentPath);
  }, [currentPath]);

  React.useEffect(() => {
    const updatePath = () => setActivePath(window.location.pathname);
    document.addEventListener('astro:page-load', updatePath);
    window.addEventListener('popstate', updatePath);
    return () => {
      document.removeEventListener('astro:page-load', updatePath);
      window.removeEventListener('popstate', updatePath);
    };
  }, []);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('astro:page-load', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('astro:page-load', onScroll);
    };
  }, []);

  const navItems = [
    { label: t.nav.home, href: PUBLIC_ROUTES.home, icon: Home },
    { label: t.nav.history, href: PUBLIC_ROUTES.history, icon: BookOpen },
    { label: t.nav.familyTree, href: PUBLIC_ROUTES.familyTree, icon: GitFork },
    { label: t.nav.contribute, href: PUBLIC_ROUTES.contribute, icon: UserPlus },
  ];

  const isActive = (href: string) =>
    href === '/'
      ? activePath === '/'
      : activePath === href || activePath.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors duration-200',
        scrolled
          ? 'border-brand-border bg-brand-surface/95 shadow-xs backdrop-blur-xs'
          : 'border-brand-border/80 bg-brand-bg/95 backdrop-blur-xs'
      )}
    >
      {/* Top Brand + Desktop Nav + Language Row */}
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16 lg:px-8">
        <a
          href={PUBLIC_ROUTES.home}
          aria-label={t.site.name}
          title={t.site.name}
          className="group flex min-w-0 items-center gap-2.5 text-brand-primary no-underline"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-accent/50 bg-brand-surface transition-colors group-hover:border-brand-accent md:h-7 md:w-7"
          >
            <span className="h-2 w-2 rounded-full bg-brand-accent" />
          </span>
          <span className="font-editorial truncate text-base font-semibold tracking-tight text-brand-primary sm:hidden">
            {t.site.shortName}
          </span>
          <span className="font-editorial hidden truncate text-base font-semibold tracking-tight text-brand-primary sm:inline sm:text-xl">
            {t.site.name}
          </span>
        </a>

        <div className="hidden items-center gap-6 md:flex">
          <nav aria-label="Primary navigation">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'text-brand-primary'
                          : 'text-brand-muted hover:text-brand-primary'
                      )}
                    >
                      {item.label}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-brand-accent"
                        />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <span className="h-4 w-px bg-brand-border" aria-hidden="true" />
          <LanguageSwitch />
        </div>

        <div className="flex shrink-0 items-center md:hidden">
          <LanguageSwitch />
        </div>
      </div>

      {/* Facebook-style Mobile Icon + Label Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-4 border-t border-brand-border bg-brand-surface md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[3.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-center transition-colors',
                active
                  ? 'text-brand-primary'
                  : 'text-brand-muted hover:text-brand-primary'
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0',
                  active ? 'text-brand-accent' : 'text-brand-muted'
                )}
                aria-hidden="true"
              />
              <span className="line-clamp-2 max-w-full text-xs font-medium leading-tight">
                {item.label}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand-accent"
                />
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
