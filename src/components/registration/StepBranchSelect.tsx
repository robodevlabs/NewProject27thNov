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
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step1Title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted sm:mt-2 sm:text-base">
          {t.contribute.step1Desc}
        </p>
      </div>

      {/* Founding Patriarch Anchor */}
      <div className="flex items-center gap-3 rounded-lg border border-brand-border bg-brand-bg/70 p-3 sm:gap-4 sm:p-4">
        <div className="flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-brand-border bg-brand-surface sm:h-14 sm:w-12">
          {rootPhoto ? (
            <img
              src={rootPhoto}
              alt={rootName}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <span className="font-editorial text-base font-semibold text-brand-primary sm:text-lg">
              {getPersonInitials(rootName)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.foundingAncestorLabel}
          </p>
          <p className="text-base font-semibold text-brand-primary sm:text-lg">{rootName}</p>
          <p className="text-xs text-brand-muted sm:text-sm">
            {formatGenerationHeader(rootAncestor?.generation_number ?? 19, language)}
          </p>
        </div>
      </div>

      {/* Six 20th-Generation Branches */}
      {loading ? (
        <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
          {BRANCH_INDICES.map((idx) => (
            <div key={idx} className="skeleton-shimmer h-20 rounded-lg sm:h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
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
                  'group relative flex min-h-[4.5rem] items-center gap-3 rounded-lg border p-3 text-left transition-all sm:min-h-24 sm:gap-3.5 sm:p-4',
                  isSelected
                    ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary'
                    : 'border-brand-border bg-brand-surface hover:border-brand-accent'
                )}
              >
                <div className="hidden h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-brand-border bg-brand-bg sm:flex">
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
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                    {positionLabel}
                  </p>
                  <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-brand-primary sm:text-base">
                    {displayName}
                  </p>
                  <p className="mt-0.5 hidden text-xs text-brand-muted sm:block">
                    {formatGenerationHeader(20, language)}
                  </p>
                  {branch && (
                    <p className="mt-0.5 text-xs text-brand-muted sm:mt-1">
                      {formatLocaleNumber(descendantCount, language)}{' '}
                      {t.contribute.recordedDescendantsLabel}
                    </p>
                  )}
                </div>

                {isSelected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-primary text-brand-surface sm:h-6 sm:w-6">
                    <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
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
