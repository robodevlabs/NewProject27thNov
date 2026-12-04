import * as React from 'react';
import { ArrowDown, ArrowUp, Calendar, Check, CheckCircle2 } from 'lucide-react';
import { formatSiblingPosition, useLanguage } from '@/hooks/use-language';
import {
  getPublicDisplayName,
  suggestSiblingOrderByBirthDate,
} from '@/lib/genealogy/person-helpers';
import { reorderSiblingsAdmin } from '@/services/admin.service';
import type { PublicPerson } from '@/types/genealogy';

interface SiblingOrderPanelProps {
  parent: PublicPerson;
  siblings: PublicPerson[];
  onOrderSaved: () => Promise<void>;
}

export function SiblingOrderPanel({
  parent,
  siblings,
  onOrderSaved,
}: SiblingOrderPanelProps) {
  const { language, t } = useLanguage();
  const c = t.admin.members.create;

  const [draft, setDraft] = React.useState<PublicPerson[]>(siblings);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    setDraft(siblings);
    setNotice(null);
    setError(null);
    setSaved(false);
  }, [parent.id, siblings]);

  if (siblings.length < 2) return null;

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setSaved(false);
    setNotice(null);
    setDraft((prev) => {
      const next = [...prev];
      const temp = next[index]!;
      next[index] = next[target]!;
      next[target] = temp;
      return next;
    });
  };

  const handleSuggestByDob = () => {
    setSaved(false);
    setError(null);
    const result = suggestSiblingOrderByBirthDate(draft);
    setDraft(result.ordered);
    if (!result.hasReliableDates || result.uncertainCount > 0) {
      setNotice(c.noReliableDobNotice);
    } else {
      setNotice(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    const { error: err } = await reorderSiblingsAdmin(
      parent.id,
      draft.map((s) => s.id)
    );
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    setSaved(true);
    setNotice(null);
    await onOrderSaved();
  };

  const hasChanges = draft.some((item, idx) => item.id !== siblings[idx]?.id);

  return (
    <section className="rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {c.siblingOrderTitle}
          </h3>
          <p className="mt-0.5 text-xs text-brand-muted">
            {getPublicDisplayName(parent, language)} · {c.siblingOrderDesc}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSuggestByDob}
          className="inline-flex h-11 items-center gap-1.5 rounded border border-brand-border bg-brand-bg px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-8 sm:px-2.5 sm:text-xs"
        >
          <Calendar className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
          <span>{c.suggestByDobBtn}</span>
        </button>
      </div>

      {notice && (
        <p className="rounded-md border border-brand-accent/40 bg-brand-accent/10 px-3 py-2 text-xs text-brand-primary">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p className="flex items-center gap-1.5 rounded-md border border-brand-primary/25 bg-brand-primary/10 px-3 py-2 text-xs font-medium text-brand-primary">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{c.orderSavedSuccess}</span>
        </p>
      )}

      <ol className="space-y-1.5">
        {draft.map((child, idx) => (
          <li
            key={child.id}
            className="flex items-center justify-between gap-2 rounded-md border border-brand-border bg-brand-bg px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-brand-primary px-2.5 text-xs font-semibold text-brand-surface">
                {formatSiblingPosition(idx + 1, draft.length, language)}
              </span>
              <div className="min-w-0">
                <p className="break-words text-sm font-medium leading-snug text-brand-primary">
                  {getPublicDisplayName(child, language)}
                </p>
                <p className="text-xs text-brand-muted">
                  {child.birth_date ? child.birth_date : t.tree.dobUnknown}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => moveItem(idx, -1)}
                disabled={idx === 0 || saving}
                aria-label="Move up"
                className="inline-flex h-11 w-11 items-center justify-center rounded border border-brand-border bg-brand-surface text-brand-primary hover:border-brand-accent disabled:opacity-35 sm:h-7 sm:w-7"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => moveItem(idx, 1)}
                disabled={idx === draft.length - 1 || saving}
                aria-label="Move down"
                className="inline-flex h-11 w-11 items-center justify-center rounded border border-brand-border bg-brand-surface text-brand-primary hover:border-brand-accent disabled:opacity-35 sm:h-7 sm:w-7"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || (!hasChanges && saved)}
          className="inline-flex h-11 items-center gap-1.5 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 disabled:opacity-50 sm:h-9 sm:text-xs"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? '…' : c.confirmOrderBtn}</span>
        </button>
      </div>
    </section>
  );
}
