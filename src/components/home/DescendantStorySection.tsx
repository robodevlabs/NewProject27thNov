import { ArrowRight, GitFork, ShieldCheck, UserPlus } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';

export function DescendantStorySection() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-bg">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-7 sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
                {t.home.contributeBannerEyebrow}
              </p>
              <h2 className="font-editorial mt-3 text-3xl font-medium text-brand-primary sm:text-4xl">
                {t.home.contributeBannerTitle}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-muted">
                {t.home.contributeBannerBody}
              </p>

              <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-brand-border bg-brand-bg p-4 text-xs leading-relaxed text-brand-muted">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent"
                  aria-hidden="true"
                />
                <p>{t.home.contributeReviewNote}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-4 lg:items-stretch">
              <a
                href={PUBLIC_ROUTES.contribute}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-brand-primary px-6 text-sm font-semibold text-brand-surface transition-colors hover:bg-brand-primary/90"
              >
                <UserPlus className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.contributeBannerCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={PUBLIC_ROUTES.familyTree}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-brand-border bg-brand-bg px-6 text-sm font-medium text-brand-primary transition-colors hover:border-brand-accent"
              >
                <GitFork className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.contributeSecondaryCta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
