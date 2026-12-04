import * as React from 'react';
import { Phone, Search } from 'lucide-react';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { TableRowsSkeleton } from '@/components/admin/AdminSkeletons';
import { listSubmissions, type SubmissionListFilter } from '@/services/admin.service';
import { ADMIN_ROUTES } from '@/constants/routes';
import type { SubmissionListItem } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

interface AdminSubmissionsViewProps {
  currentPath: string;
}

function StatusBadge({ status, t }: { status: string; t: ReturnType<typeof useLanguage>['t'] }) {
  const label = (t.admin.statusLabels as Record<string, string>)[status] ?? status;
  const isPositive = status === 'approved';
  const isNegative = status === 'rejected';
  return (
    <span
      className={cn(
        'inline-flex rounded-sm border px-2 py-0.5 text-xs font-medium',
        isPositive && 'border-brand-primary/25 bg-brand-primary/10 text-brand-primary',
        isNegative && 'border-red-200 bg-red-50 text-red-700',
        !isPositive && !isNegative && 'border-brand-accent/40 bg-brand-accent/15 text-brand-primary'
      )}
    >
      {label}
    </span>
  );
}

const PAGE_SIZE = 10;

export function AdminSubmissionsView({ currentPath }: AdminSubmissionsViewProps) {
  const { language, t } = useLanguage();
  const [statusFilter, setStatusFilter] = React.useState<SubmissionListFilter>('all');
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<SubmissionListItem[]>([]);
  const [count, setCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(id);
  }, [search]);

  React.useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedSearch]);

  React.useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(false);
    listSubmissions({ status: statusFilter, search: debouncedSearch, page, pageSize: PAGE_SIZE })
      .then(({ data: d, count: c }) => {
        if (!mounted) return;
        setData(d);
        setCount(c);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [statusFilter, debouncedSearch, page]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const filterTabs: { value: SubmissionListFilter; label: string }[] = [
    { value: 'all', label: t.admin.submissions.filterAll },
    { value: 'pending_review', label: t.admin.submissions.filterPending },
    { value: 'under_review', label: t.admin.submissions.filterUnderReview },
    { value: 'approved', label: t.admin.submissions.filterApproved },
    { value: 'rejected', label: t.admin.submissions.filterRejected },
  ];

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-xl font-bold text-brand-primary sm:text-2xl">
            {t.admin.submissions.title}
          </h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.submissions.subtitle}</p>
        </header>

        {/* Search */}
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.submissions.searchPlaceholder}
            className="h-11 w-full rounded-md border border-brand-border bg-brand-surface pl-9 pr-3 text-base text-brand-text sm:h-10 sm:text-sm"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                'inline-flex min-h-11 items-center rounded-md border px-3.5 text-sm font-medium transition-colors sm:min-h-9 sm:px-3 sm:text-xs',
                statusFilter === tab.value
                  ? 'border-brand-primary bg-brand-primary text-brand-surface'
                  : 'border-brand-border bg-brand-surface text-brand-muted hover:text-brand-primary'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loadError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {t.admin.errorLoadingData}
          </div>
        )}

        {/* Submissions Table */}
        <div className="-mx-3 overflow-x-auto overscroll-x-contain rounded-none border-y border-brand-border bg-brand-surface sm:mx-0 sm:rounded-lg sm:border">
          <table className="w-full min-w-[64rem] text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
              <tr>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.submitter}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.contact}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.branch}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.latestAncestor}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.members}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.status}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.submittedAt}</th>
                <th className="px-3 py-3 sm:px-4" />
              </tr>
            </thead>
            <tbody
              className={cn(
                'divide-y divide-brand-border transition-opacity duration-150',
                loading && data.length > 0 && 'opacity-55'
              )}
            >
              {loading && data.length === 0 ? (
                <TableRowsSkeleton rows={5} cols={8} />
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-brand-muted">
                    {t.admin.emptyState}
                  </td>
                </tr>
              ) : (
                data.map((sub) => {
                  const branchNum = sub.selected_branch_index ?? sub.parent_person?.branch_index;
                  const ancestorName = sub.parent_person
                    ? language === 'ne' && sub.parent_person.full_name_ne
                      ? sub.parent_person.full_name_ne
                      : sub.parent_person.full_name
                    : null;

                  return (
                    <tr key={sub.id} className="hover:bg-brand-bg/40">
                      <td className="px-3 py-3 sm:px-4">
                        <p className="font-medium text-brand-text">{sub.submitter_name}</p>
                        {sub.submitter_name_ne && (
                          <p className="text-xs text-brand-muted">{sub.submitter_name_ne}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 sm:px-4 text-xs">
                        {sub.submitter_phone ? (
                          <a
                            href={`tel:${sub.submitter_phone}`}
                            className="inline-flex min-h-9 items-center gap-1 font-medium text-brand-primary hover:text-brand-accent"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <span>{sub.submitter_phone}</span>
                          </a>
                        ) : (
                          <span className="text-brand-muted">{t.admin.submissions.noApplicantPhone}</span>
                        )}
                        {sub.submitter_email && (
                          <p className="mt-0.5 text-brand-muted">{sub.submitter_email}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 sm:px-4 text-xs text-brand-text">
                        {branchNum != null
                          ? `${t.tree.branchPrefix} ${formatLocaleNumber(branchNum, language)}`
                          : '—'}
                      </td>
                      <td className="px-3 py-3 sm:px-4 text-xs text-brand-text">
                        {ancestorName ? (
                          <span>
                            {ancestorName}{' '}
                            <span className="text-brand-muted">
                              ({t.tree.generationPrefix}{' '}
                              {formatLocaleNumber(sub.parent_person!.generation_number, language)})
                            </span>
                          </span>
                        ) : (
                          <span className="text-brand-muted">{t.admin.submissions.noAncestor}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 sm:px-4 text-xs text-brand-muted">
                        {formatLocaleNumber(sub.member_count, language)}
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <StatusBadge status={sub.status} t={t} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-brand-muted sm:px-4">
                        {new Date(sub.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-3 text-right sm:px-4">
                        <a
                          href={ADMIN_ROUTES.submissionDetail(sub.id)}
                          className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand-primary hover:bg-brand-bg hover:text-brand-accent sm:min-h-9 sm:text-xs"
                        >
                          {t.admin.submissions.reviewAction} →
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-brand-muted">
              {formatLocaleNumber(count, language)} total
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex min-h-11 items-center rounded-md border border-brand-border px-3 text-sm font-medium text-brand-muted disabled:opacity-40"
              >
                Previous
              </button>
              <span className="flex items-center px-1.5 text-xs text-brand-muted">
                {formatLocaleNumber(page, language)} / {formatLocaleNumber(totalPages, language)}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="inline-flex min-h-11 items-center rounded-md border border-brand-border px-3 text-sm font-medium text-brand-muted disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
