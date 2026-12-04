import * as React from 'react';
import { Search } from 'lucide-react';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { listPersons, archivePersonAdmin } from '@/services/admin.service';
import { ADMIN_ROUTES } from '@/constants/routes';
import type { PublicPerson } from '@/types/genealogy';
import { TableRowsSkeleton } from '@/components/admin/AdminSkeletons';
import { cn } from '@/lib/utils/cn';

interface AdminMembersViewProps {
  currentPath: string;
}

const PAGE_SIZE = 20;

export function AdminMembersView({ currentPath }: AdminMembersViewProps) {
  const { language, t } = useLanguage();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [genFilter, setGenFilter] = React.useState<number | 'all'>('all');
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<PublicPerson[]>([]);
  const [count, setCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  // Archive state
  const [archivingId, setArchivingId] = React.useState<string | null>(null);
  const [archiveReason, setArchiveReason] = React.useState('');
  const [archiveError, setArchiveError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(id);
  }, [query]);

  React.useEffect(() => { setPage(1); }, [genFilter, debouncedQuery]);

  const load = React.useCallback(() => {
    setLoading(true);
    listPersons({ search: debouncedQuery, generation: genFilter, page, pageSize: PAGE_SIZE })
      .then(({ data: d, count: c }) => {
        setData(d);
        setCount(c);
        setLoading(false);
      })
      .catch(() => { setLoadError(true); setLoading(false); });
  }, [debouncedQuery, genFilter, page]);

  React.useEffect(() => { load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const handleArchive = async (person: PublicPerson) => {
    if (!confirm(`${t.admin.members.archiveModal.title}: ${person.full_name}?`)) return;
    const reason = window.prompt(t.admin.members.archiveModal.reasonLabel) ?? undefined;
    setArchivingId(person.id);
    setArchiveError(null);
    const { error } = await archivePersonAdmin(person.id, reason);
    setArchivingId(null);
    if (error) { setArchiveError(error); return; }
    load();
  };

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-brand-primary sm:text-2xl">
              {t.admin.members.title}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">{t.admin.members.subtitle}</p>
          </div>
          <a
            href={ADMIN_ROUTES.memberNew}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:text-xs"
          >
            + {t.admin.nav.addMember}
          </a>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.admin.members.searchPlaceholder}
              className="h-11 w-full rounded-md border border-brand-border bg-brand-surface pl-9 pr-3 text-base text-brand-text sm:h-10 sm:text-sm"
            />
          </div>

          <select
            value={genFilter}
            onChange={(e) => {
              const v = e.target.value;
              setGenFilter(v === 'all' ? 'all' : Number(v));
            }}
            aria-label={t.tree.allGenerations}
            className="h-11 rounded-md border border-brand-border bg-brand-surface px-3 text-base text-brand-text sm:h-10 sm:w-48 sm:text-sm"
          >
            <option value="all">{t.tree.allGenerations}</option>
            {Array.from({ length: 20 }, (_, i) => i + 19).map((g) => (
              <option key={g} value={g}>
                {t.tree.generationPrefix} {formatLocaleNumber(g, language)}
              </option>
            ))}
          </select>
        </div>

        {(loadError || archiveError) && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {archiveError ?? t.admin.errorLoadingData}
          </div>
        )}

        <div className="-mx-3 overflow-x-auto overscroll-x-contain rounded-none border-y border-brand-border bg-brand-surface sm:mx-0 sm:rounded-lg sm:border">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-brand-border bg-brand-bg/60 text-xs text-brand-muted">
              <tr>
                <th className="px-3 py-3 font-medium sm:px-4">{t.member.fullNameEn}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.tree.generationLabel}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.member.banshaNumber}</th>
                <th className="px-3 py-3 font-medium sm:px-4">{t.admin.submissions.columns.status}</th>
                <th className="px-3 py-3 sm:px-4" />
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
              ) : data.length === 0
                ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-brand-muted">
                        {t.admin.emptyState}
                      </td>
                    </tr>
                  )
                : data.map((m) => (
                    <tr key={m.id} className="hover:bg-brand-bg/40">
                      <td className="px-3 py-3 sm:px-4">
                        <p className="font-medium text-brand-text">{m.full_name}</p>
                        {m.full_name_ne && (
                          <p className="text-xs text-brand-muted">{m.full_name_ne}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-brand-muted sm:px-4">
                        {formatLocaleNumber(m.generation_number, language)}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-brand-primary sm:px-4">
                        {m.bansha_number ?? '—'}
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span className="inline-flex rounded-sm border border-brand-border px-2 py-0.5 text-xs font-medium text-brand-muted">
                          {m.approval_status}
                        </span>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={ADMIN_ROUTES.memberDetail(m.id)}
                            className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand-primary hover:bg-brand-bg hover:text-brand-accent sm:min-h-9 sm:text-xs"
                          >
                            {t.admin.members.editBtn}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleArchive(m)}
                            disabled={archivingId === m.id}
                            className={cn(
                              'inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand-muted hover:bg-brand-bg hover:text-red-600 disabled:opacity-40 sm:min-h-9 sm:text-xs'
                            )}
                          >
                            {archivingId === m.id ? '…' : t.admin.members.archiveBtn}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
