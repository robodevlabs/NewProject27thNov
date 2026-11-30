import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { DEMO_FAMILY_MEMBERS, getMemberDisplayName } from '@/data/demo-family';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';

export function HistoryPageView() {
  const { language, t } = useLanguage();
  const sixChildren = DEMO_FAMILY_MEMBERS.filter((m) => m.generationNo === 20);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="border-b border-brand-border pb-8">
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

      {/* Sirapati Rishi Profile & Photo Placeholder */}
      <section className="mt-10 grid gap-8 rounded-lg border border-brand-border bg-brand-surface p-6 sm:grid-cols-12 sm:p-8">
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

      {/* Six Children (Generation 20) */}
      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-brand-primary">
          {t.history.sixChildrenTitle}
        </h2>
        <p className="mt-2 text-sm text-brand-muted">{t.history.sixChildrenSubtitle}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sixChildren.map((child, idx) => (
            <div
              key={child.id}
              className="flex flex-col justify-between rounded-lg border border-brand-border bg-brand-surface p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brand-accent">
                    {t.tree.branchPrefix} {formatLocaleNumber(idx + 1, language)}
                  </span>
                  <span className="text-brand-muted">{child.bangshaNumber}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-brand-primary">
                  {getMemberDisplayName(child, language)}
                </h3>
              </div>

              <a
                href={PUBLIC_ROUTES.familyMember(child.id)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:text-brand-accent"
              >
                {t.tree.viewProfile}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Archival Timeline */}
      <section className="mt-12 rounded-lg border border-brand-border bg-brand-surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-brand-primary">
          {t.history.timelineTitle}
        </h2>
        <ol className="mt-6 space-y-6 border-l border-brand-border pl-6">
          {(t.history.timelineItems as readonly { era: string; title: string; detail: string }[]).map((item) => (
            <li key={item.era} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-brand-surface bg-brand-accent"
              />
              <p className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                {item.era}
              </p>
              <h3 className="mt-1 text-base font-semibold text-brand-primary">{item.title}</h3>
              <p className="mt-1 text-sm text-brand-muted">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
