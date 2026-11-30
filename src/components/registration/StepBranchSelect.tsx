import { Check } from 'lucide-react';
import {
  getDemoChildren,
  getDemoDescendantCount,
  getDemoMemberById,
  getMemberDisplayName,
  ROOT_ANCESTOR_ID,
} from '@/data/demo-family';
import { formatGenerationHeader, formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';

interface StepBranchSelectProps {
  selectedBranchId: string | null;
  onSelectBranch: (branchId: string) => void;
}

export function StepBranchSelect({
  selectedBranchId,
  onSelectBranch,
}: StepBranchSelectProps) {
  const { language, t } = useLanguage();
  const rootAncestor = getDemoMemberById(ROOT_ANCESTOR_ID);
  const branches = getDemoChildren(ROOT_ANCESTOR_ID);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step1Title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          {t.contribute.step1Desc}
        </p>
      </div>

      {/* Founding Patriarch Anchor */}
      {rootAncestor && (
        <div className="flex items-center gap-4 rounded-lg border border-brand-border bg-brand-bg/70 p-4">
          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-md border border-brand-border bg-brand-surface">
            <img
              src={rootAncestor.photo ?? '/images/oldman.png'}
              alt={getMemberDisplayName(rootAncestor, language)}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
              {t.contribute.foundingAncestorLabel}
            </p>
            <p className="text-base font-semibold text-brand-primary">
              {getMemberDisplayName(rootAncestor, language)}
            </p>
            <p className="text-xs text-brand-muted">
              {formatGenerationHeader(rootAncestor.generationNo, language)}
            </p>
          </div>
        </div>
      )}

      {/* Six 20th-Generation Branches */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {branches.map((branch) => {
          const isSelected = branch.id === selectedBranchId;
          const displayName = getMemberDisplayName(branch, language);
          const descendantCount = getDemoDescendantCount(branch.id);

          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => onSelectBranch(branch.id)}
              aria-pressed={isSelected}
              className={cn(
                'group relative flex items-center gap-3.5 rounded-lg border p-3.5 text-left transition-all',
                isSelected
                  ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary'
                  : 'border-brand-border bg-brand-surface hover:border-brand-accent'
              )}
            >
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md border border-brand-border bg-brand-bg">
                <img
                  src={branch.photo ?? '/images/oldman.png'}
                  alt={displayName}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-brand-primary">
                  {displayName}
                </p>
                <p className="mt-0.5 text-xs text-brand-muted">
                  {formatGenerationHeader(branch.generationNo, language)}
                </p>
                <p className="mt-1 text-[11px] text-brand-muted">
                  {formatLocaleNumber(descendantCount, language)}{' '}
                  {t.contribute.recordedDescendantsLabel}
                </p>
              </div>

              {isSelected && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-primary text-brand-surface">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
