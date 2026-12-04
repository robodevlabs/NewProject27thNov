import * as React from 'react';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import {
  listApprovedPersons,
  peekApprovedPersons,
} from '@/services/persons.service';
import { getPublicDisplayName } from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';

function selectBranchChildren(list: PublicPerson[]): PublicPerson[] {
  return list
    .filter((p) => p.generation_number === 20)
    .sort((a, b) => {
      const sa = a.sibling_order ?? Number.MAX_SAFE_INTEGER;
      const sb = b.sibling_order ?? Number.MAX_SAFE_INTEGER;
      if (sa !== sb) return sa - sb;
      return a.full_name.localeCompare(b.full_name);
    });
}

export function HistoryPageView() {
  const { language, t } = useLanguage();
  const [sixChildren, setSixChildren] = React.useState<PublicPerson[]>([]);
  const [loading, setLoading] = React.useState(true);

  useIsomorphicLayoutEffect(() => {
    const cached = peekApprovedPersons();
    if (cached) {
      setSixChildren(selectBranchChildren(cached));
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let mounted = true;
    listApprovedPersons()
      .then((list) => {
        if (!mounted) return;
        setSixChildren(selectBranchChildren(list));
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setSixChildren([]);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
      <header className="border-b border-brand-border pb-6 sm:pb-8">
        <p className="text-xs font-medium uppercase tracking-widest text-brand-accent">
          {t.history.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-brand-primary sm:text-4xl">
          {t.history.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-brand-muted">
          {t.history.intro}
        </p>
      </header>

      {/* Founding Ancestor: Basistha Rishi */}
      <section className="mt-8 grid gap-6 rounded-lg border border-brand-accent/40 bg-brand-surface p-4 sm:mt-10 sm:grid-cols-12 sm:gap-8 sm:p-8">
        <div className="sm:col-span-4">
          <figure className="overflow-hidden rounded-lg border border-brand-border bg-brand-bg p-2">
            <div className="aspect-4/5 overflow-hidden rounded-md bg-brand-surface">
              <img
                src="/images/basistharishi.jpg"
                alt={t.history.basisthaName}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <figcaption className="mt-2 px-1 text-center text-xs text-brand-muted">
              {t.history.basisthaCaption}
            </figcaption>
          </figure>
        </div>

        <div className="space-y-4 sm:col-span-8">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-brand-accent">
              {t.history.basisthaLabel}
            </span>
            <h2 className="mt-1 text-2xl font-semibold text-brand-primary">
              {t.history.basisthaName}
            </h2>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-brand-primary">
              {t.history.basisthaBioTitle}
            </h3>
            <p className="text-sm leading-relaxed text-brand-muted">
              {t.history.basisthaBioBody}
            </p>
          </div>

          <div className="space-y-2 border-t border-brand-border pt-4">
            <h3 className="text-sm font-semibold text-brand-primary">
              {t.history.basisthaLegacyTitle}
            </h3>
            <p className="text-sm leading-relaxed text-brand-muted">
              {t.history.basisthaLegacyBody}
            </p>
          </div>
        </div>
      </section>

      {/* Sirapati Rishi Profile & Photo Placeholder */}
      <section className="mt-6 grid gap-6 rounded-lg border border-brand-border bg-brand-surface p-4 sm:mt-8 sm:grid-cols-12 sm:gap-8 sm:p-8">
        <div className="sm:col-span-4">
          <div className="flex aspect-square flex-col items-center justify-center rounded-md border border-dashed border-brand-border bg-brand-bg p-4 text-center">
            <ImageIcon className="h-8 w-8 text-brand-muted" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-brand-muted">
              {t.history.photoPlaceholder}
            </p>
          </div>
        </div>

        <div className="space-y-4 sm:col-span-8">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-brand-accent">
              {t.history.profileLabel}
            </span>
            <h2 className="mt-1 text-2xl font-semibold text-brand-primary">
              {t.history.sirapatiName}
            </h2>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-brand-primary">
              {t.history.biographyTitle}
            </h3>
            <p className="text-sm leading-relaxed text-brand-muted">
              {t.history.biographyBody}
            </p>
          </div>

          <div className="space-y-2 border-t border-brand-border pt-4">
            <h3 className="text-sm font-semibold text-brand-primary">
              {t.history.backgroundTitle}
            </h3>
            <p className="text-sm leading-relaxed text-brand-muted">
              {t.history.backgroundBody}
            </p>
          </div>
        </div>
      </section>

      {/* Six Children / Branches */}
      <section className="mt-10 sm:mt-12">
        <h2 className="text-2xl font-semibold text-brand-primary">
          {t.history.sixChildrenTitle}
        </h2>
        <p className="mt-2 text-sm text-brand-muted">{t.history.sixChildrenSubtitle}</p>

        {loading ? (
          <div
            className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-hidden="true"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5"
              >
                <div className="skeleton-shimmer h-3 w-20 rounded" />
                <div className="skeleton-shimmer mt-3 h-5 w-3/4 rounded" />
                <div className="skeleton-shimmer mt-4 h-4 w-24 rounded" />
              </div>
            ))}
          </div>
        ) : sixChildren.length === 0 ? (
          <div className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-6 text-sm text-brand-muted">
            {t.home.branchesEmptyNotice}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sixChildren.map((child, idx) => (
              <a
                key={child.id}
                href={`${PUBLIC_ROUTES.familyTree}?branch=${child.branch_index ?? idx + 1}`}
                className="group rounded-lg border border-brand-border bg-brand-surface p-4 transition-colors hover:border-brand-accent sm:p-5"
              >
                <span className="text-xs font-medium text-brand-accent">
                  {t.tree.branchPrefix}{' '}
                  {formatLocaleNumber(child.branch_index ?? idx + 1, language)}
                </span>
                <h3 className="mt-2 text-base font-semibold text-brand-primary group-hover:text-brand-accent">
                  {getPublicDisplayName(child, language)}
                </h3>
                <span className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-brand-muted group-hover:text-brand-primary">
                  {t.home.branchCardCta}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Archival Timeline */}
      <section className="mt-10 rounded-lg border border-brand-border bg-brand-surface p-4 sm:mt-12 sm:p-8">
        <h2 className="text-xl font-semibold text-brand-primary">{t.history.timelineTitle}</h2>
        <ol className="mt-6 space-y-5 border-l border-brand-border pl-4 sm:pl-5">
          {t.history.timelineItems.map((item) => (
            <li key={item.era} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-brand-accent bg-brand-surface sm:-left-[25px]"
              />
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {item.era}
              </p>
              <h3 className="mt-0.5 text-base font-semibold text-brand-primary">{item.title}</h3>
              <p className="mt-1 text-sm text-brand-muted">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
