import * as React from 'react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { listAuditLogs } from '@/services/admin.service';
import type { AuditLog } from '@/types/genealogy';
import { TableRowsSkeleton } from '@/components/admin/AdminSkeletons';
import { cn } from '@/lib/utils/cn';

interface AdminActivityViewProps {
  currentPath: string;
}

const PAGE_SIZE = 20;

const ACTION_OPTIONS = [
  'submission_received',
  'submission_under_review',
  'submission_correction_requested',
  'submission_approved',
  'submission_rejected',
  'person_updated',
  'person_archived',
];

export function AdminActivityView({ currentPath }: AdminActivityViewProps) {
  const { language, t } = useLanguage();
  const [actionFilter, setActionFilter] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<AuditLog[]>([]);
  const [count, setCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    setPage(1);
  }, [actionFilter]);

  React.useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(false);
    listAuditLogs({ action: actionFilter, page, pageSize: PAGE_SIZE })
      .then(({ data: rows, count: total }) => {
        if (!mounted) return;
        setData(rows);
        setCount(total);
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
  }, [actionFilter, page]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const renderEntityLink = (log: AuditLog) => {
    if (log.entity_type === 'submission') {
      return (
        <a
          href={ADMIN_ROUTES.submissionDetail(log.entity_id)}
          className="inline-flex min-h-9 items-center font-mono text-xs text-brand-primary underline-offset-2 hover:text-brand-accent hover:underline"
        >
          submission:{log.entity_id.slice(0, 8)}…
        </a>
      );
    }
    if (log.entity_type === 'person') {
      return (
        <a
          href={ADMIN_ROUTES.memberDetail(log.entity_id)}
          className="inline-flex min-h-9 items-center font-mono text-xs text-brand-primary underline-offset-2 hover:text-brand-accent hover:underline"
        >
          person:{log.entity_id.slice(0, 8)}…
        </a>
      );
    }
    return (
      <span className="font-mono text-xs text-brand-muted">
        {log.entity_type}:{log.entity_id.slice(0, 8)}
      </span>
    );
  };

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-brand-primary sm:text-2xl">{t.admin.activity.title}</h1>
            <p className="mt-1 text-sm text-brand-muted">{t.admin.activity.subtitle}</p>
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label={t.admin.activity.filterAll}
            className="h-11 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-base text-brand-text sm:h-10 sm:w-64 sm:text-sm"
          >
            <option value="">{t.admin.activity.filterAll}</option>
            {ACTION_OPTIONS.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </header>

        {loadError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {t.admin.errorLoadingData}
          </div>
        )}

        <div className="-mx-3 overflow-x-auto overscroll-x-contain rounded-none border-y border-brand-border bg-brand-surface sm:mx-0 sm:rounded-lg sm:border">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
              <tr>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.activity.columns.timestamp}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.activity.columns.action}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.activity.columns.description}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.activity.columns.entity}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.activity.columns.actor}</th>
              </tr>
            </thead>
            <tbody
              className={cn(
                'divide-y divide-brand-border transition-opacity duration-150',
                loading && data.length > 0 && 'opacity-50'
              )}
            >
              {loading && data.length === 0 ? (
                <TableRowsSkeleton rows={8} cols={5} />
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-10 text-center text-sm text-brand-muted">
                    {t.admin.activity.noActivity}
                  </td>
                </tr>
              ) : (
                data.map((log) => (
                  <tr key={log.id} className="hover:bg-brand-bg/40">
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-brand-muted sm:px-4">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <span className="rounded-sm border border-brand-border bg-brand-bg px-2 py-0.5 font-mono text-xs text-brand-primary">
                        {log.action}
                      </span>
                    </td>
                    <td className="max-w-md px-3 py-3 text-xs text-brand-text sm:px-4">
                      {log.description ?? '—'}
                    </td>
                    <td className="px-3 py-3 sm:px-4">{renderEntityLink(log)}</td>
                    <td className="px-3 py-3 font-mono text-xs text-brand-muted sm:px-4">
                      {log.actor_admin_id ? log.actor_admin_id.slice(0, 8) : 'public'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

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
