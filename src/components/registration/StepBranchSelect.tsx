import { Check } from 'lucide-react';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import {
  countDescendants,
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

const BRANCH_INDICES = [1, 2, 3, 4, 5, 6] as const;

interface StepBranchSelectProps {
  rootAncestor: PublicPerson | null;
  branches: PublicPerson[];
  childrenMap: Map<string, PublicPerson[]>;
  selectedBranchId: string | null;
  selectedBranchIndex: number | null;
  loading: boolean;
  onSelectBranch: (branchId: string | null, branchIndex: number) => void;
}

export function StepBranchSelect({
  rootAncestor,
  branches,
  childrenMap,
  selectedBranchId,
  selectedBranchIndex,
  loading,
  onSelectBranch,
}: StepBranchSelectProps) {
  const { language, t } = useLanguage();

  const rootName = rootAncestor
    ? getPublicDisplayName(rootAncestor, language)
    : language === 'ne'
    ? 'सिरपति ऋषि'
    : 'Sirapati Rishi';
  const rootPhoto = rootAncestor ? getApprovedPhotoSrc(rootAncestor) : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step1Title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-brand-muted">
          {t.contribute.step1Desc}
        </p>
      </div>

      {/* Founding Patriarch Anchor */}
      <div className="flex items-center gap-4 rounded-lg border border-brand-border bg-brand-bg/70 p-4">
        <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-brand-border bg-brand-surface">
          {rootPhoto ? (
            <img
              src={rootPhoto}
              alt={rootName}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <span className="font-editorial text-lg font-semibold text-brand-primary">
              {getPersonInitials(rootName)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.foundingAncestorLabel}
          </p>
          <p className="text-lg font-semibold text-brand-primary">{rootName}</p>
          <p className="text-sm text-brand-muted">
            {formatGenerationHeader(rootAncestor?.generation_number ?? 19, language)}
          </p>
        </div>
      </div>

      {/* Six 20th-Generation Branches */}
      {loading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {BRANCH_INDICES.map((idx) => (
            <div key={idx} className="skeleton-shimmer h-24 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BRANCH_INDICES.map((idx, pos) => {
            const branch =
              branches.find((b) => b.sibling_order === idx) ??
              branches[pos] ??
              null;

            const isSelected = branch
              ? branch.id === selectedBranchId
              : selectedBranchIndex === idx;
            const positionLabel = formatSiblingPosition(idx, 6, language);
            const displayName = branch
              ? getPublicDisplayName(branch, language)
              : positionLabel;
            const photoSrc = branch ? getApprovedPhotoSrc(branch) : null;
            const descendantCount = branch ? countDescendants(branch.id, childrenMap) : 0;

            return (
              <button
                key={branch?.id ?? `branch-${idx}`}
                type="button"
                onClick={() => onSelectBranch(branch?.id ?? null, idx)}
                aria-pressed={isSelected}
                className={cn(
                  'group relative flex min-h-24 items-center gap-3.5 rounded-lg border p-4 text-left transition-all',
                  isSelected
                    ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary'
                    : 'border-brand-border bg-brand-surface hover:border-brand-accent'
                )}
              >
                <div className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-brand-border bg-brand-bg">
                  {photoSrc ? (
                    <img
                      src={photoSrc}
                      alt={displayName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-editorial px-1 text-center text-xs font-semibold text-brand-primary">
                      {positionLabel}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
                    {positionLabel}
                  </p>
                  <p className="truncate text-base font-semibold text-brand-primary">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    {formatGenerationHeader(20, language)}
                  </p>
                  {branch && (
                    <p className="mt-1 text-xs text-brand-muted">
                      {formatLocaleNumber(descendantCount, language)}{' '}
                      {t.contribute.recordedDescendantsLabel}
                    </p>
                  )}
                </div>

                {isSelected && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-primary text-brand-surface">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
