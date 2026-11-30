import { ArrowRight } from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { DEMO_FAMILY_MEMBERS } from '@/data/demo-family';
import { DEMO_SUBMISSIONS } from '@/data/demo-submissions';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';

interface AdminOverviewViewProps {
  currentPath: string;
}

export function AdminOverviewView({ currentPath }: AdminOverviewViewProps) {
  const { language, t } = useLanguage();

  const pendingCount = DEMO_SUBMISSIONS.filter(
    (s) => s.status === 'pending' || s.status === 'under_review'
  ).length;
  const approvedCount = DEMO_SUBMISSIONS.filter((s) => s.status === 'approved').length;

  const stats = [
    {
      label: t.admin.overview.statTotalMembers,
      value: formatLocaleNumber(DEMO_FAMILY_MEMBERS.length, language),
    },
    {
      label: t.admin.overview.statPendingSubmissions,
      value: formatLocaleNumber(pendingCount, language),
    },
    {
      label: t.admin.overview.statApprovedSubmissions,
      value: formatLocaleNumber(approvedCount, language),
    },
    {
      label: t.admin.overview.statGenerations,
      value: `${formatLocaleNumber(19, language)}–${formatLocaleNumber(26, language)}`,
    },
  ];

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-brand-primary">{t.admin.overview.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.overview.subtitle}</p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-brand-border bg-brand-surface p-5"
            >
              <p className="text-xs font-medium text-brand-muted">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold text-brand-primary">{stat.value}</p>
            </div>
          ))}
        </div>

        <section className="rounded-lg border border-brand-border bg-brand-surface">
          <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.admin.overview.recentSubmissions}
            </h2>
            <a
              href={ADMIN_ROUTES.submissions}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:text-brand-accent"
            >
              {t.admin.overview.viewAll}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">{t.admin.submissions.columns.id}</th>
                  <th className="px-5 py-3 font-medium">{t.admin.submissions.columns.submitter}</th>
                  <th className="px-5 py-3 font-medium">{t.admin.submissions.columns.branch}</th>
                  <th className="px-5 py-3 font-medium">{t.admin.submissions.columns.status}</th>
                  <th className="px-5 py-3 font-medium">{t.admin.submissions.columns.submittedAt}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {DEMO_SUBMISSIONS.map((sub) => (
                  <tr key={sub.id} className="hover:bg-brand-bg/40">
                    <td className="px-5 py-3 font-mono text-xs text-brand-primary">{sub.id}</td>
                    <td className="px-5 py-3 text-brand-text">{sub.submitterName}</td>
                    <td className="px-5 py-3 text-brand-muted">{sub.targetBranchLabel}</td>
                    <td className="px-5 py-3">
                      <span
                        className={
                          sub.status === 'approved'
                            ? 'inline-flex rounded-sm border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 text-xs font-medium text-brand-primary'
                            : 'inline-flex rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 text-xs font-medium text-brand-primary'
                        }
                      >
                        {t.admin.statusLabels[sub.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-brand-muted">{sub.submittedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
