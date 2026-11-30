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
import { getBranchLabelNumeral, getPublicMemberName } from './helpers';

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
  const [activeBranchIdx, setActiveBranchIdx] = React.useState<number>(1);

  const activeBranch =
    branches.find((b) => b.index === activeBranchIdx) ?? branches[0];

  const rootDisplayName = sirapati
    ? getPublicMemberName(sirapati, language)
    : language === 'ne'
    ? 'सिरपति ऋषि'
    : 'Sirapati Rishi';

  return (
    <section className="relative overflow-hidden border-b border-brand-border bg-brand-primary text-brand-surface">
      {/* Subtle archival hairline framing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brand-accent/35"
      />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2.5 border-b border-brand-accent/40 pb-2 text-xs font-medium uppercase tracking-[0.16em] text-brand-accent">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
              <span>{t.home.eyebrow}</span>
            </div>

            <h1 className="font-editorial mt-6 text-3xl font-medium tracking-tight text-brand-surface sm:text-5xl sm:leading-[1.12]">
              {t.home.heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-brand-bg/80 sm:text-lg">
              {t.home.heroBody}
            </p>

            {/* Hero Actions */}
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <a
                href={PUBLIC_ROUTES.familyTree}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-accent px-6 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-accent/90"
              >
                <GitFork className="h-4 w-4" aria-hidden="true" />
                <span>{t.home.exploreCta}</span>
              </a>

              <a
                href={PUBLIC_ROUTES.history}
                className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-surface/25 bg-brand-surface/5 px-6 text-sm font-medium text-brand-surface transition-colors hover:border-brand-accent/70 hover:bg-brand-surface/10"
              >
                <BookOpen className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.historyCta}</span>
              </a>
            </div>

            <div className="mt-5">
              <a
                href={PUBLIC_ROUTES.contribute}
                className="inline-flex items-center gap-2 text-sm font-medium text-brand-bg/75 underline-offset-4 transition-colors hover:text-brand-accent hover:underline"
              >
                <UserPlus className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                <span>{t.home.contributeCta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Bespoke Interactive Lineage Composition */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-brand-accent/30 bg-[#1B2838] p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between border-b border-brand-surface/10 pb-3 text-[11px] font-medium uppercase tracking-wider text-brand-bg/65">
                <span>{t.home.lineageCaption}</span>
                <span className="font-mono text-brand-accent">
                  {formatLocaleNumber(19, language)} → {formatLocaleNumber(20, language)}
                </span>
              </div>

              {/* Root Ancestor Anchor */}
              <div className="mt-5 flex flex-col items-center text-center">
                <span className="text-[11px] font-medium uppercase tracking-widest text-brand-accent">
                  {formatGenerationHeader(19, language)}
                </span>
                <div className="mt-1.5 rounded-lg border border-brand-accent/50 bg-brand-primary px-5 py-2.5">
                  <p className="font-editorial text-lg font-medium text-brand-surface">
                    {rootDisplayName}
                  </p>
                </div>
              </div>

              {/* Delicate Gold SVG Branch Connections */}
              <div className="mx-auto max-w-sm" aria-hidden="true">
                <svg
                  viewBox="0 0 400 72"
                  className="h-16 w-full overflow-visible"
                  fill="none"
                >
                  <line
                    x1="200"
                    y1="0"
                    x2="200"
                    y2="24"
                    stroke="#B28B50"
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />
                  {NODE_X_POSITIONS.map((x, idx) => {
                    const branchNum = idx + 1;
                    const isSelected = branchNum === activeBranchIdx;
                    return (
                      <path
                        key={branchNum}
                        d={`M 200 24 C 200 46, ${x} 28, ${x} 68`}
                        stroke="#B28B50"
                        strokeWidth={isSelected ? 2.2 : 1.1}
                        strokeOpacity={isSelected ? 1 : 0.32}
                        className="transition-all duration-300 motion-reduce:transition-none"
                      />
                    );
                  })}
                </svg>
              </div>

              {/* Interactive 6 Branch Nodes */}
              <div
                role="tablist"
                aria-label={t.home.branchesTitle}
                className="mx-auto grid max-w-sm grid-cols-6 gap-1.5"
              >
                {branches.map((branch) => {
                  const isSelected = branch.index === activeBranchIdx;
                  return (
                    <button
                      key={branch.index}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveBranchIdx(branch.index)}
                      onFocus={() => setActiveBranchIdx(branch.index)}
                      onClick={() => setActiveBranchIdx(branch.index)}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-md border py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-brand-accent',
                        isSelected
                          ? 'border-brand-accent bg-brand-accent text-brand-primary'
                          : 'border-brand-surface/15 bg-brand-primary/70 text-brand-surface/80 hover:border-brand-accent/60 hover:text-brand-surface'
                      )}
                    >
                      <span className="font-editorial text-sm font-semibold">
                        {getBranchLabelNumeral(branch.index, language)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Branch Preview Strip */}
              <div className="mt-4 rounded-lg border border-brand-surface/12 bg-brand-primary/80 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-brand-accent">
                      {t.tree.branchPrefix}{' '}
                      {formatLocaleNumber(activeBranch?.index ?? 1, language)} ·{' '}
                      {formatGenerationHeader(20, language)}
                    </p>
                    {loading ? (
                      <div className="mt-1.5 h-4 w-36 animate-pulse rounded bg-brand-surface/15" />
                    ) : activeBranch?.person ? (
                      <p className="font-editorial mt-0.5 truncate text-base font-medium text-brand-surface">
                        {getPublicMemberName(activeBranch.person, language)}
                      </p>
                    ) : (
                      <p className="mt-0.5 truncate text-xs text-brand-bg/65">
                        {t.home.lineageAwaitingRecord}
                      </p>
                    )}
                  </div>

                  <a
                    href={`${PUBLIC_ROUTES.familyTree}?branch=${activeBranch?.index ?? 1}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-brand-accent/50 px-3 py-1.5 text-xs font-medium text-brand-accent transition-colors hover:bg-brand-accent hover:text-brand-primary"
                  >
                    <span>{t.home.branchCardCta}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <p className="mt-3 text-center text-[11px] text-brand-bg/55">
                {t.home.lineageSelectHint}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
