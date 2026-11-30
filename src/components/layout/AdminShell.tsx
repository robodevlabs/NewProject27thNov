import * as React from 'react';
import {
  FileCheck2,
  GitFork,
  LayoutDashboard,
  Menu,
  Users,
  X,
  ArrowLeft,
} from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';
import { cn } from '@/lib/utils/cn';

interface AdminShellProps {
  currentPath: string;
  children: React.ReactNode;
}

export function AdminShell({ currentPath, children }: AdminShellProps) {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = [
    {
      label: t.admin.nav.overview,
      href: ADMIN_ROUTES.overview,
      icon: LayoutDashboard,
    },
    {
      label: t.admin.nav.submissions,
      href: ADMIN_ROUTES.submissions,
      icon: FileCheck2,
    },
    {
      label: t.admin.nav.members,
      href: ADMIN_ROUTES.members,
      icon: Users,
    },
    {
      label: t.admin.nav.familyTree,
      href: ADMIN_ROUTES.familyTree,
      icon: GitFork,
    },
  ];

  const isActive = (href: string) =>
    href === ADMIN_ROUTES.overview
      ? currentPath === ADMIN_ROUTES.overview
      : currentPath === href || currentPath.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg">
      <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-brand-primary lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <a href={ADMIN_ROUTES.overview} className="text-sm font-semibold text-brand-primary sm:text-base">
              {t.site.shortName}
            </a>
            <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 text-xs font-medium text-brand-primary">
              {t.admin.portalLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitch />
            <a
              href={PUBLIC_ROUTES.home}
              className="hidden items-center gap-1.5 rounded-md border border-brand-border px-2.5 py-1.5 text-xs font-medium text-brand-muted hover:bg-brand-bg hover:text-brand-primary sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.nav.publicSite}
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Desktop Sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav aria-label="Administrative navigation" className="sticky top-20 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-brand-primary text-brand-surface'
                      : 'text-brand-muted hover:bg-brand-surface hover:text-brand-primary'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 top-14 z-30 bg-brand-primary/20 lg:hidden" onClick={() => setMobileOpen(false)}>
            <aside
              className="h-full w-64 border-r border-brand-border bg-brand-surface p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <nav aria-label="Mobile administrative navigation" className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium',
                        active
                          ? 'bg-brand-primary text-brand-surface'
                          : 'text-brand-muted hover:bg-brand-bg hover:text-brand-primary'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
                <a
                  href={PUBLIC_ROUTES.home}
                  className="mt-4 flex items-center gap-2 rounded-md border border-brand-border px-3 py-2 text-xs font-medium text-brand-muted"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.nav.publicSite}
                </a>
              </nav>
            </aside>
          </div>
        )}

        <main id="main-content" className="min-w-0 flex-1 space-y-6">
          <div className="rounded-md border border-brand-accent/40 bg-brand-accent/10 px-4 py-2.5 text-xs text-brand-primary">
            {t.admin.previewNotice}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
