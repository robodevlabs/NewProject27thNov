import { ChevronRight } from 'lucide-react';
import { getDemoAncestryPath, getMemberDisplayName, type FamilyMember } from '@/data/demo-family';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import type { ApplicantContact, DraftGenerationMember, RegistrationStep } from './types';

interface StepReviewSubmitProps {
  anchorAncestor: FamilyMember;
  members: DraftGenerationMember[];
  contact: ApplicantContact;
  submitError: string | null;
  onJumpToStep: (step: RegistrationStep) => void;
}

export function StepReviewSubmit({
  anchorAncestor,
  members,
  contact,
  submitError,
  onJumpToStep,
}: StepReviewSubmitProps) {
  const { language, t } = useLanguage();
  const ancestryPath = getDemoAncestryPath(anchorAncestor.id);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step5Title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          {t.contribute.step5Desc}
        </p>
      </div>

      {/* Existing Ancestral Connection */}
      <section className="rounded-lg border border-brand-border bg-brand-bg/60 p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewExistingSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="text-xs font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          {ancestryPath.map((node, index) => (
            <span key={node.id} className="inline-flex items-center gap-1.5">
              {index > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
              )}
              <span
                className={
                  index === ancestryPath.length - 1
                    ? 'font-semibold text-brand-primary'
                    : 'text-brand-text'
                }
              >
                {getMemberDisplayName(node, language)}{' '}
                <span className="text-xs font-normal text-brand-muted">
                  ({formatGenerationHeader(node.generationNo, language)})
                </span>
              </span>
            </span>
          ))}
        </div>
      </section>

      {/* Newly Added Generations */}
      <section className="rounded-lg border border-brand-border bg-brand-surface p-5">
        <div className="flex items-center justify-between gap-2 border-b border-brand-border pb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewNewSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(4)}
            className="text-xs font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>

        <ol className="mt-4 divide-y divide-brand-border">
          {members.map((member, index) => {
            const isApplicant = index === members.length - 1;
            const prev = index > 0 ? members[index - 1] : null;
            const parentName =
              index === 0
                ? getMemberDisplayName(anchorAncestor, language)
                : prev?.fullName.trim() || '';

            return (
              <li key={member.clientId} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-brand-primary">
                      {member.fullName.trim()}
                    </span>
                    {member.fullNameNe.trim() && (
                      <span className="text-sm text-brand-muted">
                        ({member.fullNameNe.trim()})
                      </span>
                    )}
                    {isApplicant && (
                      <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                        {t.contribute.applicantBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    {formatGenerationHeader(member.generationNo, language)} ·{' '}
                    {t.contribute.childOfPrefix} {parentName}
                    {member.birthDate.trim() ? ` · ${member.birthDate.trim()}` : ''}
                  </p>
                </div>

                <span className="text-xs text-brand-muted">
                  {t.contribute.livingOptions[member.livingStatus]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Applicant Contact */}
      <section className="rounded-lg border border-brand-border bg-brand-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewContactSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(4)}
            className="text-xs font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-brand-text">
          <span>{contact.email.trim()}</span>
          {contact.phone.trim() && <span className="text-brand-muted">{contact.phone.trim()}</span>}
        </div>
      </section>

      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-brand-accent bg-brand-accent/10 px-4 py-3 text-sm text-brand-primary"
        >
          {submitError}
        </div>
      )}
    </div>
  );
}
