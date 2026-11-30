import * as React from 'react';
import { Search } from 'lucide-react';
import {
  DEMO_FAMILY_MEMBERS,
  getMemberDisplayName,
} from '@/data/demo-family';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { cn } from '@/lib/utils/cn';

interface AdminMembersViewProps {
  currentPath: string;
}

export function AdminMembersView({ currentPath }: AdminMembersViewProps) {
  const { language, t } = useLanguage();
  const [query, setQuery] = React.useState('');
  const [genFilter, setGenFilter] = React.useState<number | 'all'>('all');
  const [selectedId, setSelectedId] = React.useState(DEMO_FAMILY_MEMBERS[0]?.id ?? '');

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_FAMILY_MEMBERS.filter((m) => {
      if (genFilter !== 'all' && m.generationNo !== genFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        (m.fullNameNe?.toLowerCase().includes(q) ?? false) ||
        (m.bangshaNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, genFilter]);

  const selected = DEMO_FAMILY_MEMBERS.find((m) => m.id === selectedId) ?? filtered[0] ?? null;

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-brand-primary">{t.admin.members.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.members.subtitle}</p>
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
              className="h-10 w-full rounded-md border border-brand-border bg-brand-surface pl-9 pr-3 text-sm text-brand-text"
            />
          </div>

          <select
            value={genFilter}
            onChange={(e) => {
              const v = e.target.value;
              setGenFilter(v === 'all' ? 'all' : Number(v));
            }}
            aria-label={t.tree.allGenerations}
            className="h-10 rounded-md border border-brand-border bg-brand-surface px-3 text-sm text-brand-text sm:w-48"
          >
            <option value="all">{t.tree.allGenerations}</option>
            {[19, 20, 21, 22, 23, 24, 25, 26].map((g) => (
              <option key={g} value={g}>
                {t.tree.generationPrefix} {formatLocaleNumber(g, language)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="max-h-[520px] overflow-auto rounded-lg border border-brand-border bg-brand-surface lg:col-span-7">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 border-b border-brand-border bg-brand-bg text-xs text-brand-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">{t.tree.banshaLabel}</th>
                  <th className="px-4 py-3 font-medium">{t.member.profileEyebrow}</th>
                  <th className="px-4 py-3 font-medium">{t.tree.generationLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedId(m.id)}
                    className={cn(
                      'cursor-pointer transition-colors',
                      selected?.id === m.id ? 'bg-brand-accent/10' : 'hover:bg-brand-bg/50'
                    )}
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-brand-primary">
                      {m.bangshaNumber}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-brand-text">
                      {getMemberDisplayName(m, language)}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-brand-muted">
                      {formatLocaleNumber(m.generationNo, language)}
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
                    {t.admin.members.editPreviewTitle}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-brand-primary">
                    {getMemberDisplayName(selected, language)}
                  </h2>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      Full Name (EN)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={selected.fullName}
                      className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.member.banshaNumber}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={selected.bangshaNumber}
                      className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 font-mono text-sm text-brand-text"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.member.dateOfBirth}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={selected.dateOfBirth ?? t.tree.dobUnknown}
                      className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled
                  className="h-9 rounded-md bg-brand-primary px-4 text-xs font-medium text-brand-surface opacity-60"
                >
                  {t.admin.members.savePreview}
                </button>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
