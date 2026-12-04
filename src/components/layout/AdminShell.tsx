import * as React from 'react';
import {
  FileCheck2,
  GitFork,
  LayoutDashboard,
  Menu,
  Users,
  X,
  ArrowLeft,
  ClipboardList,
  Settings,
  LogOut,
  UserPlus,
} from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';
import { ShellAuthSkeleton } from '@/components/admin/AdminSkeletons';
import { cn } from '@/lib/utils/cn';

interface AdminShellProps {
  currentPath: string;
  children: React.ReactNode;
}

export function AdminShell({ currentPath, children }: AdminShellProps) {
  const { t } = useLanguage();
  const { session, adminProfile, hasCachedAdmin, loading, signOut } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  // Close the mobile drawer with Escape and prevent the page behind it from scrolling.
  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  // Auth guard redirect
  React.useEffect(() => {
    if (!loading && !session) {
      window.location.href = ADMIN_ROUTES.signIn;
    }
  }, [loading, session]);

  const handleSignOut = async () => {
    if (!confirm(t.admin.logoutConfirm)) return;
    setSigningOut(true);
    await signOut();
  };

  const navItems = [
    { label: t.admin.nav.overview, href: ADMIN_ROUTES.overview, icon: LayoutDashboard },
    { label: t.admin.nav.submissions, href: ADMIN_ROUTES.submissions, icon: FileCheck2 },
    { label: t.admin.nav.members, href: ADMIN_ROUTES.members, icon: Users },
    { label: t.admin.nav.addMember, href: ADMIN_ROUTES.memberNew, icon: UserPlus },
    { label: t.admin.nav.familyTree, href: ADMIN_ROUTES.familyTree, icon: GitFork },
    { label: t.admin.nav.activity, href: ADMIN_ROUTES.activity, icon: ClipboardList },
    { label: t.admin.nav.settings, href: ADMIN_ROUTES.settings, icon: Settings },
  ];

  const isActive = (href: string) =>
    href === ADMIN_ROUTES.overview
      ? currentPath === ADMIN_ROUTES.overview
      : currentPath === href || currentPath.startsWith(`${href}/`);

  // Before session resolves and no cache: render nothing (brief moment, then redirect)
  if (!loading && !session) return null;

  // Show skeleton chrome only on cold first load (no cached profile)
  const showAuthSkeleton = loading && !hasCachedAdmin;

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg">
      {/* ─── Top bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setMobileOpen((p) => !p)}
              className="-ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-brand-border text-brand-primary hover:bg-brand-bg lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
            <a
              href={ADMIN_ROUTES.overview}
              className="min-w-0 truncate text-sm font-semibold text-brand-primary sm:text-base"
            >
              {t.site.shortName}
            </a>
            <span className="hidden shrink-0 rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 text-xs font-medium text-brand-primary sm:inline-flex">
              {t.admin.portalLabel}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <div className="hidden sm:block">
              <LanguageSwitch />
            </div>

            {adminProfile && (
              <span className="hidden text-xs font-medium text-brand-muted sm:flex sm:items-center sm:gap-1.5">
                {adminProfile.display_name}
                <span className="rounded-sm border border-brand-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">
                  {adminProfile.role}
                </span>
              </span>
            )}

            <a
              href={PUBLIC_ROUTES.home}
              className="hidden min-h-9 items-center gap-1.5 rounded-md border border-brand-border px-2.5 py-1.5 text-xs font-medium text-brand-muted hover:bg-brand-bg hover:text-brand-primary sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              {t.nav.publicSite}
            </a>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label={t.admin.logout}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-brand-border text-brand-muted hover:bg-brand-bg hover:text-brand-primary disabled:opacity-50 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-2.5 sm:py-1.5"
            >
              <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden />
              <span className="hidden sm:block">{t.admin.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        {/* ─── Desktop Sidebar ───────────────────────────────────────────── */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav aria-label="Administrative navigation" className="sticky top-[4.5rem] space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-100',
                    active
                      ? 'bg-brand-primary text-brand-surface'
                      : 'text-brand-muted hover:bg-brand-surface hover:text-brand-primary'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* ─── Mobile drawer ─────────────────────────────────────────────── */}
        {mobileOpen && (
          <div
            className="fixed inset-0 top-14 z-30 bg-brand-primary/20 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={t.admin.portalLabel}
              className="h-full w-[min(18rem,calc(100vw-3rem))] overflow-y-auto border-r border-brand-border bg-brand-surface p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-brand-primary">
                  {t.admin.portalLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={t.nav.closeMenu}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-brand-border text-brand-primary hover:bg-brand-bg"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <nav aria-label="Mobile administrative navigation" className="space-y-0.5">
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
                        'flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium',
                        active
                          ? 'bg-brand-primary text-brand-surface'
                          : 'text-brand-muted hover:bg-brand-bg hover:text-brand-primary'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
                <a
                  href={PUBLIC_ROUTES.home}
                  className="mt-4 flex min-h-11 items-center gap-2 rounded-md border border-brand-border px-3 py-2.5 text-sm font-medium text-brand-muted"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                  {t.nav.publicSite}
                </a>
              </nav>

              <div className="mt-4 border-t border-brand-border pt-4">
                <LanguageSwitch />
              </div>
            </aside>
          </div>
        )}

        {/* ─── Main content ──────────────────────────────────────────────── */}
        <main id="main-content" className="min-w-0 flex-1 space-y-4 sm:space-y-6">
          {showAuthSkeleton ? <ShellAuthSkeleton /> : children}
        </main>
      </div>
    </div>
  );
}
