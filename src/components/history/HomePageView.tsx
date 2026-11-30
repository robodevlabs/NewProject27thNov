import { ArrowRight, BookOpen, GitFork, UserPlus } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  DEMO_FAMILY_MEMBERS,
  getMemberDisplayName,
} from '@/data/demo-family';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';

export function HomePageView() {
  const { language, t } = useLanguage();
  const sixBranches = DEMO_FAMILY_MEMBERS.filter((m) => m.generationNo === 20);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-brand-border bg-brand-bg">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-accent/40 bg-brand-surface px-3 py-1 text-xs font-medium text-brand-primary">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
              {t.home.eyebrow}
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-brand-primary sm:text-5xl">
              {t.home.heroTitle}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-brand-muted sm:text-lg">
              {t.home.heroBody}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={PUBLIC_ROUTES.familyTree}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-6 text-sm font-medium text-brand-surface transition-colors hover:bg-brand-primary/90"
              >
                <GitFork className="h-4 w-4" aria-hidden="true" />
                {t.home.exploreCta}
              </a>
              <a
                href={PUBLIC_ROUTES.history}
                className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-border bg-brand-surface px-6 text-sm font-medium text-brand-primary transition-colors hover:border-brand-accent"
              >
                <BookOpen className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                {t.home.historyCta}
              </a>
              <a
                href={PUBLIC_ROUTES.contribute}
                className="inline-flex h-11 items-center gap-2 rounded-md border border-transparent px-4 text-sm font-medium text-brand-muted transition-colors hover:text-brand-primary"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {t.home.contributeCta}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Historical Introduction to Sirapati Rishi */}
      <section className="border-b border-brand-border bg-brand-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="flex aspect-4/3 flex-col items-center justify-center rounded-lg border border-brand-border bg-brand-bg p-6 text-center">
                <span className="text-xs font-medium uppercase tracking-widest text-brand-accent">
                  {t.tree.generationPrefix} {formatLocaleNumber(19, language)}
                </span>
                <p className="mt-2 text-lg font-semibold text-brand-primary">
                  {language === 'ne' ? 'सिरपति ऋषि' : 'Sirapati Rishi'}
                </p>
                <p className="mt-1 text-xs text-brand-muted">{t.history.photoPlaceholder}</p>
              </div>
            </div>

            <div className="md:col-span-8">
              <p className="text-xs font-medium uppercase tracking-widest text-brand-accent">
                {t.home.sirapatiSubtitle}
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-brand-primary sm:text-3xl">
                {t.home.sirapatiTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-brand-muted sm:text-base">
                {t.home.sirapatiBody}
              </p>
              <a
                href={PUBLIC_ROUTES.history}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:text-brand-accent"
              >
                {t.home.historyCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Six Ancestral Branches */}
      <section className="border-b border-brand-border bg-brand-bg">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold text-brand-primary sm:text-3xl">
              {t.home.branchesTitle}
            </h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">
              {t.home.branchesSubtitle}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sixBranches.map((branch, idx) => (
              <a
                key={branch.id}
                href={`${PUBLIC_ROUTES.familyTree}?branch=${branch.branchIndex ?? idx + 1}`}
                className="group flex flex-col justify-between rounded-lg border border-brand-border bg-brand-surface p-5 transition-colors hover:border-brand-accent"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-brand-accent">
                      {t.tree.branchPrefix} {formatLocaleNumber(branch.branchIndex ?? idx + 1, language)}
                    </span>
                    <span className="rounded-sm border border-brand-border bg-brand-bg px-2 py-0.5 text-xs text-brand-muted">
                      {branch.bangshaNumber}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-brand-primary group-hover:text-brand-accent">
                    {getMemberDisplayName(branch, language)}
                  </h3>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-3 text-xs font-medium text-brand-primary">
                  <span>{t.home.branchCardCta}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-brand-accent transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Generational Overview & Contribute CTA */}
      <section className="bg-brand-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold text-brand-primary sm:text-3xl">
              {t.home.generationsTitle}
            </h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">
              {t.home.generationsSubtitle}
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-brand-border bg-brand-bg p-6">
              <span className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                {t.tree.generationPrefix} {formatLocaleNumber(19, language)}–{formatLocaleNumber(22, language)}
              </span>
              <h3 className="mt-2 text-lg font-semibold text-brand-primary">
                {t.home.gen19to22Title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                {t.home.gen19to22Desc}
              </p>
            </div>

            <div className="rounded-lg border border-brand-border bg-brand-bg p-6">
              <span className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                {t.tree.generationPrefix} {formatLocaleNumber(23, language)}–{formatLocaleNumber(26, language)}+
              </span>
              <h3 className="mt-2 text-lg font-semibold text-brand-primary">
                {t.home.gen23to26Title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                {t.home.gen23to26Desc}
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-lg border border-brand-border bg-brand-primary p-6 text-brand-surface sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <h3 className="text-xl font-semibold text-brand-surface">
                {t.home.contributeBannerTitle}
              </h3>
              <p className="mt-2 text-sm text-brand-surface/80">
                {t.home.contributeBannerBody}
              </p>
            </div>
            <a
              href={PUBLIC_ROUTES.contribute}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-brand-accent px-5 text-sm font-medium text-brand-surface transition-colors hover:bg-brand-accent/90"
            >
              {t.home.contributeBannerCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
