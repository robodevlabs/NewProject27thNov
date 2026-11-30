import * as React from 'react';
import { Search } from 'lucide-react';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { listSubmissions } from '@/services/admin.service';
import { ADMIN_ROUTES } from '@/constants/routes';
import type { SubmissionWithMemberCount } from '@/types/genealogy';
import type { SubmissionStatus } from '@/types/database';
import { cn } from '@/lib/utils/cn';

interface AdminSubmissionsViewProps {
  currentPath: string;
}

type FilterValue = SubmissionStatus | 'all';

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
  const [statusFilter, setStatusFilter] = React.useState<FilterValue>('all');
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<SubmissionWithMemberCount[]>([]);
  const [count, setCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  // Debounce search
  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(id);
  }, [search]);

  React.useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedSearch]);

  React.useEffect(() => {
    let mounted = true;
    setLoading(true);
    listSubmissions({ status: statusFilter, search: debouncedSearch, page, pageSize: PAGE_SIZE }).then(
      ({ data: d, count: c }) => {
        if (!mounted) return;
        setData(d);
        setCount(c);
        setLoadError(d.length === 0 && c === 0 && page === 1 ? false : false);
        setLoading(false);
      }
    ).catch(() => {
      if (!mounted) return;
      setLoadError(true);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, [statusFilter, debouncedSearch, page]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const filterTabs: { value: FilterValue; label: string }[] = [
    { value: 'all', label: t.admin.submissions.filterAll },
    { value: 'submitted', label: t.admin.submissions.filterPending },
    { value: 'under_review', label: t.admin.submissions.filterUnderReview },
    { value: 'correction_requested', label: t.admin.submissions.filterCorrectionRequested },
    { value: 'approved', label: t.admin.submissions.filterApproved },
    { value: 'rejected', label: t.admin.submissions.filterRejected },
  ];

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-brand-primary">{t.admin.submissions.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.submissions.subtitle}</p>
        </header>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.submissions.searchPlaceholder}
            className="h-10 w-full rounded-md border border-brand-border bg-brand-surface pl-9 pr-3 text-sm text-brand-text"
          />
        </div>

        {/* Filter tabs */}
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

        {loadError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {t.admin.errorLoadingData}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-brand-border bg-brand-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.submitter}</th>
                <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.members}</th>
                <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.status}</th>
                <th className="px-4 py-3 font-medium">{t.admin.submissions.columns.submittedAt}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-4 py-3">
                        <div className="h-5 w-full animate-pulse rounded bg-brand-border" />
                      </td>
                    </tr>
                  ))
                : data.length === 0
                ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-brand-muted">
                        {t.admin.emptyState}
                      </td>
                    </tr>
                  )
                : data.map((sub) => (
                    <tr key={sub.id} className="hover:bg-brand-bg/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-text">{sub.submitter_name}</p>
                        <p className="text-xs text-brand-muted">{sub.submitter_email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-muted">
                        {formatLocaleNumber(sub.member_count, language)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sub.status} t={t} />
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-muted">
                        {new Date(sub.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={ADMIN_ROUTES.submissionDetail(sub.id)}
                          className="text-xs font-medium text-brand-primary hover:text-brand-accent"
                        >
                          Review →
                        </a>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-brand-muted">
              {formatLocaleNumber(count, language)} total
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-muted disabled:opacity-40"
              >
                Previous
              </button>
              <span className="flex items-center px-2 text-xs text-brand-muted">
                {formatLocaleNumber(page, language)} / {formatLocaleNumber(totalPages, language)}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-md border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-muted disabled:opacity-40"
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
