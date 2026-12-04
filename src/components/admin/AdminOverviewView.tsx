import * as React from 'react';
import { ArrowRight, UserPlus } from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { OverviewSkeleton } from '@/components/admin/AdminSkeletons';
import {
  getDashboardStats,
  getRecentSubmissions,
  getRecentAuditLogs,
} from '@/services/admin.service';
import type { AdminDashboardStats, Submission, AuditLog } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

interface AdminOverviewViewProps {
  currentPath: string;
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useLanguage();
  const label = (t.admin.statusLabels as Record<string, string>)[status] ?? status;
  const isPositive = status === 'approved';
  return (
    <span
      className={cn(
        'inline-flex rounded-sm border px-2 py-0.5 text-xs font-medium',
        isPositive
          ? 'border-brand-primary/25 bg-brand-primary/10 text-brand-primary'
          : 'border-brand-accent/40 bg-brand-accent/15 text-brand-primary'
      )}
    >
      {label}
    </span>
  );
}

export function AdminOverviewView({ currentPath }: AdminOverviewViewProps) {
  const { language, t } = useLanguage();

  const [stats, setStats] = React.useState<AdminDashboardStats | null>(null);
  const [recentSubs, setRecentSubs] = React.useState<Submission[]>([]);
  const [recentLogs, setRecentLogs] = React.useState<AuditLog[]>([]);
  const [loadError, setLoadError] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    Promise.all([getDashboardStats(), getRecentSubmissions(5), getRecentAuditLogs(8)]).then(
      ([s, subs, logs]) => {
        if (!mounted) return;
        if (!s) setLoadError(true);
        setStats(s);
        setRecentSubs(subs);
        setRecentLogs(logs);
        setLoading(false);
      }
    );
    return () => { mounted = false; };
  }, []);

  const statCards = stats
    ? [
        {
          label: t.admin.overview.statTotalMembers,
          value: formatLocaleNumber(stats.approved_members_count, language),
        },
        {
          label: t.admin.overview.statPendingSubmissions,
          value: formatLocaleNumber(stats.pending_submissions_count, language),
        },
        {
          label: t.admin.overview.statApprovedSubmissions,
          value: formatLocaleNumber(stats.approved_submissions_count, language),
        },
        {
          label: t.admin.overview.statGenerations,
          value:
            stats.min_generation != null && stats.max_generation != null
              ? `${formatLocaleNumber(stats.min_generation, language)}–${formatLocaleNumber(stats.max_generation, language)}`
              : '—',
        },
      ]
    : [];

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-brand-primary sm:text-2xl">{t.admin.overview.title}</h1>
            <p className="mt-1 text-sm text-brand-muted">{t.admin.overview.subtitle}</p>
          </div>
          <a
            href={ADMIN_ROUTES.memberNew}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:text-xs"
          >
            <UserPlus className="h-4 w-4 text-brand-accent" aria-hidden="true" />
            <span>{t.admin.nav.addMember}</span>
          </a>
        </header>

        {loadError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {t.admin.errorLoadingData}
          </div>
        )}

        {loading ? (
          <OverviewSkeleton />
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((s) => (
                <div key={s.label} className="rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5">
                  <p className="text-xs font-medium text-brand-muted">{s.label}</p>
                  <p className="mt-2 text-2xl font-bold text-brand-primary">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Recent submissions */}
              <section className="rounded-lg border border-brand-border bg-brand-surface">
                <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-3 sm:px-5 sm:py-4">
                  <h2 className="text-base font-semibold text-brand-primary">
                    {t.admin.overview.recentSubmissions}
                  </h2>
                  <a
                    href={ADMIN_ROUTES.submissions}
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-primary hover:text-brand-accent sm:min-h-0 sm:text-xs"
                  >
                    {t.admin.overview.viewAll}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="divide-y divide-brand-border">
                  {recentSubs.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-brand-muted sm:px-5">
                      {t.admin.overview.noSubmissions}
                    </p>
                  ) : (
                    recentSubs.map((sub) => (
                      <a
                        key={sub.id}
                        href={ADMIN_ROUTES.submissionDetail(sub.id)}
                        className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 hover:bg-brand-bg/50 sm:px-5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-brand-text">
                            {sub.submitter_name}
                          </p>
                          <p className="text-xs text-brand-muted">
                            {new Date(sub.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge status={sub.status} />
                      </a>
                    ))
                  )}
                </div>
              </section>

              {/* Recent activity */}
              <section className="rounded-lg border border-brand-border bg-brand-surface">
                <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-3 sm:px-5 sm:py-4">
                  <h2 className="text-base font-semibold text-brand-primary">
                    {t.admin.overview.recentActivity}
                  </h2>
                  <a
                    href={ADMIN_ROUTES.activity}
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-primary hover:text-brand-accent sm:min-h-0 sm:text-xs"
                  >
                    {t.admin.overview.viewAllActivity}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="divide-y divide-brand-border">
                  {recentLogs.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-brand-muted sm:px-5">
                      {t.admin.overview.noActivity}
                    </p>
                  ) : (
                    recentLogs.map((log) => (
                      <div key={log.id} className="px-4 py-3 sm:px-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-sm border border-brand-border px-1.5 py-0.5 font-mono text-xs text-brand-primary">
                            {log.action}
                          </span>
                          <span className="text-xs text-brand-muted">
                            {new Date(log.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {log.description && (
                          <p className="mt-0.5 line-clamp-2 break-words text-xs text-brand-muted">{log.description}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
