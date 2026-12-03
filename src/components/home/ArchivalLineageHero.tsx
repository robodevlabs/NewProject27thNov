import * as React from 'react';
import { ArrowRight, BookOpen, GitFork, UserPlus } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  useLanguage,
} from '@/hooks/use-language';
import type { PublicPerson } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';
import { getPublicMemberName } from './helpers';

interface ArchivalLineageHeroProps {
  sirapati: PublicPerson | null;
  branches: Array<{ index: number; person: PublicPerson | null }>;
  loading: boolean;
}

const NODE_X_POSITIONS = [38, 102, 166, 234, 298, 362] as const;

export function ArchivalLineageHero({
  sirapati,
  branches,
  loading,
}: ArchivalLineageHeroProps) {
  const { language, t } = useLanguage();
  const [hoveredBranchIdx, setHoveredBranchIdx] = React.useState<number | null>(null);

  const rootDisplayName = sirapati
    ? getPublicMemberName(sirapati, language)
    : language === 'ne'
    ? 'सिरपति ऋषि'
    : 'Sirapati Rishi';

  return (
    <section className="relative overflow-hidden border-b border-brand-border bg-brand-primary text-brand-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brand-accent/35"
      />

      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Interactive Lineage Chart (First on Mobile, Right on Desktop) */}
          <div className="order-1 lg:order-2 lg:col-span-5">
            <div className="rounded-xl border border-brand-accent/30 bg-[#1B2838] p-4 shadow-sm sm:p-6">
              <div className="flex items-center justify-between border-b border-brand-surface/10 pb-2.5 text-[11px] font-medium uppercase tracking-wider text-brand-bg/65">
                <span>{t.home.lineageCaption}</span>
                <span className="font-mono text-brand-accent">
                  {formatLocaleNumber(19, language)} → {formatLocaleNumber(20, language)}
                </span>
              </div>

              {/* Root Ancestor Anchor */}
              <div className="mt-4 flex flex-col items-center text-center">
                <span className="text-[11px] font-medium uppercase tracking-widest text-brand-accent">
                  {formatGenerationHeader(19, language)}
                </span>
                <a
                  href={
                    sirapati
                      ? `${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(sirapati.id)}`
                      : PUBLIC_ROUTES.familyTree
                  }
                  className="mt-1 rounded-lg border border-brand-accent/50 bg-brand-primary px-4 py-2 transition-colors hover:border-brand-accent"
                >
                  <p className="font-editorial text-base font-medium text-brand-surface sm:text-lg">
                    {rootDisplayName}
                  </p>
                </a>
              </div>

              {/* Delicate Gold SVG Branch Connections */}
              <div className="mx-auto max-w-sm" aria-hidden="true">
                <svg
                  viewBox="0 0 400 56"
                  className="h-11 w-full overflow-visible sm:h-14"
                  fill="none"
                >
                  <line
                    x1="200"
                    y1="0"
                    x2="200"
                    y2="18"
                    stroke="#B28B50"
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />
                  {NODE_X_POSITIONS.map((x, idx) => {
                    const branchNum = idx + 1;
                    const isHighlighted = branchNum === hoveredBranchIdx;
                    return (
                      <path
                        key={branchNum}
                        d={`M 200 18 C 200 38, ${x} 22, ${x} 52`}
                        stroke="#B28B50"
                        strokeWidth={isHighlighted ? 2.2 : 1.15}
                        strokeOpacity={isHighlighted ? 1 : 0.38}
                        className="transition-all duration-300 motion-reduce:transition-none"
                      />
                    );
                  })}
                </svg>
              </div>

              {/* Clickable Branch Names Opening Their Family Tree */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2">
                {branches.map((branch) => {
                  const isHighlighted = branch.index === hoveredBranchIdx;
                  const label = branch.person
                    ? getPublicMemberName(branch.person, language)
                    : `${t.tree.branchPrefix} ${formatLocaleNumber(branch.index, language)}`;
                  const href = branch.person
                    ? `${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(branch.person.id)}`
                    : `${PUBLIC_ROUTES.familyTree}?branch=${branch.index}`;

                  return loading ? (
                    <div
                      key={branch.index}
                      className="h-10 animate-pulse rounded-md border border-brand-surface/10 bg-brand-primary/60 sm:h-12"
                    />
                  ) : (
                    <a
                      key={branch.index}
                      href={href}
                      onMouseEnter={() => setHoveredBranchIdx(branch.index)}
                      onMouseLeave={() => setHoveredBranchIdx(null)}
                      onFocus={() => setHoveredBranchIdx(branch.index)}
                      onBlur={() => setHoveredBranchIdx(null)}
                      className={cn(
                        'flex min-h-10 items-center justify-center rounded-md border px-2 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-brand-accent sm:min-h-12 sm:px-2.5 sm:py-2',
                        isHighlighted
                          ? 'border-brand-accent bg-brand-accent text-brand-primary'
                          : 'border-brand-surface/18 bg-brand-primary/80 text-brand-surface hover:border-brand-accent/70'
                      )}
                    >
                      <span className="font-editorial line-clamp-2 text-xs font-medium leading-snug sm:text-sm">
                        {label}
                      </span>
                    </a>
                  );
                })}
              </div>

              {/* Primary Explore Family Tree CTA directly under chart on mobile */}
              <div className="mt-4 lg:hidden">
                <a
                  href={PUBLIC_ROUTES.familyTree}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-accent px-5 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-accent/90"
                >
                  <GitFork className="h-4 w-4" aria-hidden="true" />
                  <span>{t.home.exploreCta}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Editorial Copy & CTAs (Second on Mobile, Left on Desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="inline-flex items-center gap-2 border-b border-brand-accent/40 pb-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-brand-accent sm:text-xs">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
              <span>{t.home.eyebrow}</span>
            </div>

            <h1 className="font-editorial mt-4 text-2xl font-medium tracking-tight text-brand-surface sm:mt-6 sm:text-5xl sm:leading-[1.12]">
              {t.home.heroTitle}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-bg/80 sm:mt-5 sm:text-lg">
              {t.home.heroBody}
            </p>

            {/* Hero Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              <a
                href={PUBLIC_ROUTES.familyTree}
                className="hidden h-11 items-center gap-2 rounded-md bg-brand-accent px-6 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-accent/90 lg:inline-flex"
              >
                <GitFork className="h-4 w-4" aria-hidden="true" />
                <span>{t.home.exploreCta}</span>
              </a>

              <a
                href={PUBLIC_ROUTES.history}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-surface/25 bg-brand-surface/5 px-5 text-sm font-medium text-brand-surface transition-colors hover:border-brand-accent/70 hover:bg-brand-surface/10 sm:h-11 sm:px-6"
              >
                <BookOpen className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.historyCta}</span>
              </a>

              <a
                href="#register-family"
                className="inline-flex h-10 items-center gap-1.5 px-2 text-sm font-medium text-brand-bg/80 underline-offset-4 transition-colors hover:text-brand-accent hover:underline"
              >
                <UserPlus className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.contributeCta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
