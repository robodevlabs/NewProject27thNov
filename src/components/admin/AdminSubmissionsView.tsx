import * as React from 'react';
import { DEMO_SUBMISSIONS, type DemoSubmissionStatus } from '@/data/demo-submissions';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { cn } from '@/lib/utils/cn';

interface AdminSubmissionsViewProps {
  currentPath: string;
}

export function AdminSubmissionsView({ currentPath }: AdminSubmissionsViewProps) {
  const { language, t } = useLanguage();
  const [statusFilter, setStatusFilter] = React.useState<DemoSubmissionStatus | 'all'>('all');
  const [selectedId, setSelectedId] = React.useState<string>(DEMO_SUBMISSIONS[0]?.id ?? '');

  const filtered = React.useMemo(() => {
    if (statusFilter === 'all') return DEMO_SUBMISSIONS;
    return DEMO_SUBMISSIONS.filter((s) => s.status === statusFilter);
  }, [statusFilter]);

  const selected = DEMO_SUBMISSIONS.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const filterTabs: { value: DemoSubmissionStatus | 'all'; label: string }[] = [
    { value: 'all', label: t.admin.submissions.filterAll },
    { value: 'pending', label: t.admin.submissions.filterPending },
    { value: 'under_review', label: t.admin.submissions.filterUnderReview },
    { value: 'approved', label: t.admin.submissions.filterApproved },
  ];

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-brand-primary">{t.admin.submissions.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.submissions.subtitle}</p>
        </header>

        <div className="flex flex-wrap gap-2">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === tab.value
                  ? 'border-brand-primary bg-brand-primary text-brand-surface'
                  : 'border-brand-border bg-brand-surface text-brand-muted hover:text-brand-primary'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-x-auto rounded-lg border border-brand-border bg-brand-surface lg:col-span-7">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.id}</th>
                  <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.submitter}</th>
                  <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.members}</th>
                  <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filtered.map((sub) => (
                  <tr
                    key={sub.id}
                    onClick={() => setSelectedId(sub.id)}
                    className={cn(
                      'cursor-pointer transition-colors',
                      selected?.id === sub.id ? 'bg-brand-accent/10' : 'hover:bg-brand-bg/50'
                    )}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-brand-primary">{sub.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-text">{sub.submitterName}</p>
                      <p className="text-xs text-brand-muted">{sub.targetBranchLabel}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {formatLocaleNumber(sub.members.length, language)}
                    </td>
                    <td className="px-4 py-3">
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="rounded-lg border border-brand-border bg-brand-surface p-5 lg:col-span-5">
            {selected ? (
              <div className="space-y-4">
                <div className="border-b border-brand-border pb-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                    {t.admin.submissions.detailTitle}
                  </p>
                  <h2 className="mt-1 font-mono text-base font-semibold text-brand-primary">
                    {selected.id}
                  </h2>
                  <p className="mt-1 text-xs text-brand-muted">
                    {selected.submitterName} · {selected.submitterEmail}
                  </p>
                </div>

                <p className="text-sm text-brand-text">{selected.notes}</p>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    {t.admin.submissions.proposedMembers}
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {selected.members.map((m) => (
                      <li
                        key={m.fullName}
                        className="rounded-md border border-brand-border bg-brand-bg p-3 text-sm"
                      >
                        <p className="font-semibold text-brand-primary">
                          {language === 'ne' && m.fullNameNe ? m.fullNameNe : m.fullName}
                        </p>
                        <p className="mt-0.5 text-xs text-brand-muted">
                          {t.tree.generationPrefix} {formatLocaleNumber(m.generationNo, language)} ·{' '}
                          {m.dateOfBirth ?? t.tree.dobUnknown}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-brand-border pt-4">
                  <button
                    type="button"
                    disabled
                    className="h-9 rounded-md bg-brand-primary px-4 text-xs font-medium text-brand-surface opacity-60"
                  >
                    {t.admin.submissions.approvePreview}
                  </button>
                  <button
                    type="button"
                    disabled
                    className="h-9 rounded-md border border-brand-border px-4 text-xs font-medium text-brand-muted opacity-60"
                  >
                    {t.admin.submissions.rejectPreview}
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
