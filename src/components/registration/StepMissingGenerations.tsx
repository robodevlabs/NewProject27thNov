import { Minus, Plus } from 'lucide-react';
import { getMemberDisplayName, type FamilyMember } from '@/data/demo-family';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';
import type { DraftGenerationMember } from './types';

interface StepMissingGenerationsProps {
  anchorAncestor: FamilyMember;
  members: DraftGenerationMember[];
  onAddGeneration: () => void;
  onRemoveLastGeneration: () => void;
}

export function StepMissingGenerations({
  anchorAncestor,
  members,
  onAddGeneration,
  onRemoveLastGeneration,
}: StepMissingGenerationsProps) {
  const { language, t } = useLanguage();
  const anchorName = getMemberDisplayName(anchorAncestor, language);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step3Title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          {t.contribute.step3Desc}
        </p>
      </div>

      {/* Visual Vertical Lineage Sequence */}
      <div className="relative pl-6">
        <div
          aria-hidden="true"
          className="absolute bottom-6 left-2.5 top-6 w-px bg-brand-border"
        />

        <div className="space-y-3.5">
          {/* Existing Ancestor Anchor */}
          <div className="relative rounded-lg border border-brand-primary/30 bg-brand-bg/80 p-4">
            <span
              aria-hidden="true"
              className="absolute -left-[19px] top-6 h-2.5 w-2.5 rounded-full border-2 border-brand-primary bg-brand-surface"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-sm border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                  {t.contribute.existingAnchorBadge}
                </span>
                <p className="mt-1.5 text-base font-semibold text-brand-primary">
                  {anchorName}
                </p>
              </div>
              <span className="text-xs font-medium text-brand-muted">
                {formatGenerationHeader(anchorAncestor.generationNo, language)}
              </span>
            </div>
          </div>

          {/* Newly Added Generations */}
          {members.map((member, index) => {
            const isApplicant = index === members.length - 1;
            const previousMember = index > 0 ? members[index - 1] : null;
            const parentLabel =
              index === 0
                ? `${anchorName} (${formatGenerationHeader(anchorAncestor.generationNo, language)})`
                : previousMember?.fullName.trim()
                ? `${previousMember.fullName.trim()} (${formatGenerationHeader(previousMember.generationNo, language)})`
                : formatGenerationHeader(
                    previousMember?.generationNo ?? member.generationNo - 1,
                    language
                  );

            return (
              <div
                key={member.clientId}
                className={cn(
                  'relative rounded-lg border bg-brand-surface p-4 transition-colors',
                  isApplicant ? 'border-brand-accent ring-1 ring-brand-accent/30' : 'border-brand-border'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute -left-[19px] top-6 h-2.5 w-2.5 rounded-full border-2 bg-brand-surface',
                    isApplicant ? 'border-brand-accent' : 'border-brand-muted'
                  )}
                />

                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                        {isApplicant
                          ? t.contribute.applicantBadge
                          : t.contribute.newGenerationBadge}
                      </span>
                      <span className="text-xs font-semibold text-brand-primary">
                        {formatGenerationHeader(member.generationNo, language)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-medium text-brand-text">
                      {member.fullName.trim() || formatGenerationHeader(member.generationNo, language)}
                    </p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {t.contribute.childOfPrefix} {parentLabel}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Remove Generation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-border bg-brand-bg/50 px-4 py-3">
        <p className="text-xs text-brand-muted">{t.contribute.chainSummaryNote}</p>

        <div className="flex flex-wrap items-center gap-2">
          {members.length > 1 && (
            <button
              type="button"
              onClick={onRemoveLastGeneration}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-xs font-medium text-brand-primary hover:border-brand-accent"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.contribute.removeLastGenBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onAddGeneration}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand-primary bg-brand-primary px-3.5 text-xs font-medium text-brand-surface hover:bg-brand-primary/90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.contribute.addNextGenBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
