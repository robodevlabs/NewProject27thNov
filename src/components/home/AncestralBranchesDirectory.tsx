import { ArrowRight, RefreshCw } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import { getPublicPhotoUrl } from '@/services/storage.service';
import type { PublicPerson } from '@/types/genealogy';
import {
  countApprovedDescendants,
  getBranchLabelNumeral,
  getPublicMemberName,
} from './helpers';

interface AncestralBranchesDirectoryProps {
  branches: Array<{ index: number; person: PublicPerson | null }>;
  allPersons: PublicPerson[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function AncestralBranchesDirectory({
  branches,
  allPersons,
  loading,
  error,
  onRetry,
}: AncestralBranchesDirectoryProps) {
  const { language, t } = useLanguage();

  const hasAnyBranchPerson = branches.some((b) => b.person !== null);

  return (
    <section className="border-b border-brand-border bg-brand-bg">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
              {t.home.branchesEyebrow}
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-medium text-brand-primary sm:text-4xl">
              {t.home.branchesTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
              {t.home.branchesSubtitle}
            </p>
          </div>

          <a
            href={PUBLIC_ROUTES.familyTree}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-primary hover:text-brand-accent"
          >
            <span>{t.home.exploreCta}</span>
            <ArrowRight className="h-4 w-4 text-brand-accent" aria-hidden="true" />
          </a>
        </div>

        {/* Error banner (never falls back to fake demo names) */}
        {error && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-brand-border bg-brand-surface px-5 py-4">
            <p className="text-sm text-brand-muted">{t.home.branchesLoadError}</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-brand-border bg-brand-bg px-4 py-2 text-sm font-medium text-brand-primary hover:border-brand-accent"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.home.branchesRetry}</span>
            </button>
          </div>
        )}

        {/* Empty-state notice when DB has 0 approved Gen 20 records */}
        {!loading && !error && !hasAnyBranchPerson && (
          <div className="mt-8 rounded-lg border border-brand-border bg-brand-surface px-5 py-3.5 text-xs text-brand-muted">
            {t.home.branchesEmptyNotice}
          </div>
        )}

        {/* Editorial Archival Index */}
        <div className="mt-8 divide-y divide-brand-border rounded-xl border border-brand-border bg-brand-surface">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 px-5 py-5 sm:px-7"
                >
                  <div className="flex items-center gap-4 sm:gap-6">
                    <div className="skeleton-shimmer h-12 w-12 rounded-lg" />
                    <div className="space-y-2">
                      <div className="skeleton-shimmer h-3 w-24 rounded" />
                      <div className="skeleton-shimmer h-5 w-44 rounded" />
                    </div>
                  </div>
                  <div className="skeleton-shimmer h-4 w-24 rounded" />
                </div>
              ))
            : branches.map((branch) => {
                const person = branch.person;
                const displayName = person
                  ? getPublicMemberName(person, language)
                  : t.home.branchAwaitingName;
                const secondaryName =
                  person && language === 'en' && person.full_name_ne?.trim()
                    ? person.full_name_ne.trim()
                    : person && language === 'ne'
                    ? person.full_name
                    : null;
                const photoUrl = person?.photo_path
                  ? getPublicPhotoUrl(person.photo_path)
                  : null;
                const descendantCount = person
                  ? countApprovedDescendants(person.id, allPersons)
                  : 0;
                const numeral = getBranchLabelNumeral(branch.index, language);

                return (
                  <a
                    key={branch.index}
                    href={`${PUBLIC_ROUTES.familyTree}?branch=${branch.index}`}
                    className="group flex flex-col justify-between gap-4 px-4 py-4 transition-colors hover:bg-brand-bg/60 sm:flex-row sm:items-center sm:px-7 sm:py-5"
                  >
                    <div className="flex min-w-0 items-center gap-4 sm:gap-6">
                      {/* Portrait if approved, otherwise refined typographic numeral seal */}
                      {photoUrl ? (
                        <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-brand-bg">
                          <img
                            src={photoUrl}
                            alt={displayName}
                            loading="lazy"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-bg transition-colors group-hover:border-brand-accent/70">
                          <span className="font-editorial text-lg font-semibold text-brand-primary">
                            {numeral}
                          </span>
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold uppercase tracking-wider text-brand-accent">
                            {formatSiblingPosition(branch.index, 6, language)}
                          </span>
                          <span className="text-brand-border" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-brand-muted">
                            {formatGenerationHeader(20, language)}
                          </span>
                        </div>

                        <h3 className="font-editorial mt-1 break-words text-lg font-medium leading-snug text-brand-primary transition-colors group-hover:text-brand-accent sm:text-2xl">
                          {displayName}
                        </h3>

                        {secondaryName && secondaryName !== displayName && (
                          <p className="mt-0.5 break-words text-sm text-brand-muted">
                            {secondaryName}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                      {descendantCount > 0 && (
                        <span className="rounded-full border border-brand-border bg-brand-bg px-3 py-1 text-xs text-brand-muted">
                          {formatLocaleNumber(descendantCount, language)}{' '}
                          {t.home.branchDescendantsSuffix}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary group-hover:text-brand-accent">
                        <span>{t.home.branchCardCta}</span>
                        <ArrowRight
                          className="h-4 w-4 text-brand-accent transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </a>
                );
              })}
        </div>
      </div>
    </section>
  );
}
