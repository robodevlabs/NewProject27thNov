import * as React from 'react';
import { Menu, X } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';
import { cn } from '@/lib/utils/cn';

interface PublicNavbarProps {
  currentPath: string;
}

export function PublicNavbar({ currentPath }: PublicNavbarProps) {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: t.nav.home, href: PUBLIC_ROUTES.home },
    { label: t.nav.history, href: PUBLIC_ROUTES.history },
    { label: t.nav.familyTree, href: PUBLIC_ROUTES.familyTree },
    { label: t.nav.contribute, href: PUBLIC_ROUTES.contribute },
  ];

  const isActive = (href: string) =>
    href === '/'
      ? currentPath === '/'
      : currentPath === href || currentPath.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors duration-200',
        scrolled
          ? 'border-brand-border bg-brand-surface/95 shadow-xs backdrop-blur-xs'
          : 'border-brand-border/80 bg-brand-bg/95 backdrop-blur-xs'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href={PUBLIC_ROUTES.home}
          className="group flex items-center gap-3 text-brand-primary no-underline"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-accent/50 bg-brand-surface transition-colors group-hover:border-brand-accent"
          >
            <span className="h-2 w-2 rounded-full bg-brand-accent" />
          </span>
          <span className="font-editorial text-lg font-semibold tracking-tight text-brand-primary sm:text-xl">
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
                        'relative rounded-md px-3 py-2 text-sm font-medium transition-colors',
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

        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitch />
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-brand-border bg-brand-surface text-brand-primary hover:bg-brand-bg"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-brand-border bg-brand-surface px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-brand-primary/8 text-brand-primary'
                        : 'text-brand-muted hover:bg-brand-bg hover:text-brand-primary'
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
