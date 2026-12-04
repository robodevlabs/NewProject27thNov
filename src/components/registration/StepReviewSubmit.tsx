import { ChevronRight } from 'lucide-react';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import { buildAncestryPath, getPublicDisplayName } from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';
import type { ApplicantContact, DraftGenerationMember, RegistrationStep } from './types';

interface StepReviewSubmitProps {
  personMap: Map<string, PublicPerson>;
  anchorAncestor: PublicPerson | null;
  fallbackAnchorLabel: string;
  fallbackAnchorGen: number;
  members: DraftGenerationMember[];
  contact: ApplicantContact;
  submitError: string | null;
  onJumpToStep: (step: RegistrationStep) => void;
}

export function StepReviewSubmit({
  personMap,
  anchorAncestor,
  fallbackAnchorLabel,
  fallbackAnchorGen,
  members,
  contact,
  submitError,
  onJumpToStep,
}: StepReviewSubmitProps) {
  const { language, t } = useLanguage();
  const ancestryPath = anchorAncestor
    ? buildAncestryPath(anchorAncestor.id, personMap)
    : [];
  const anchorLabel = anchorAncestor
    ? getPublicDisplayName(anchorAncestor, language)
    : fallbackAnchorLabel;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step5Title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-brand-muted">
          {t.contribute.step5Desc}
        </p>
      </div>

      {/* Existing Ancestral Connection */}
      <section className="rounded-lg border border-brand-border bg-brand-bg/60 p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewExistingSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-base">
          {ancestryPath.length > 0 ? (
            ancestryPath.map((node, index) => (
              <span key={node.id} className="inline-flex items-center gap-1.5">
                {index > 0 && (
                  <ChevronRight className="h-4 w-4 text-brand-muted" aria-hidden="true" />
                )}
                <span
                  className={
                    index === ancestryPath.length - 1
                      ? 'font-semibold text-brand-primary'
                      : 'text-brand-text'
                  }
                >
                  {getPublicDisplayName(node, language)}{' '}
                  <span className="text-xs font-normal text-brand-muted">
                    ({formatGenerationHeader(node.generation_number, language)})
                  </span>
                </span>
              </span>
            ))
          ) : (
            <span className="font-semibold text-brand-primary">
              {anchorLabel}{' '}
              <span className="text-xs font-normal text-brand-muted">
                ({formatGenerationHeader(fallbackAnchorGen, language)})
              </span>
            </span>
          )}
        </div>
      </section>

      {/* Newly Added Generations */}
      <section className="rounded-lg border border-brand-border bg-brand-surface p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-brand-border pb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewNewSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(4)}
            className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>

        <ol className="mt-4 divide-y divide-brand-border">
          {members.map((member, index) => {
            const isApplicant = index === members.length - 1;
            const prev = index > 0 ? members[index - 1] : null;
            const parentName =
              index === 0 ? anchorLabel : prev?.fullName.trim() || '';

            return (
              <li
                key={member.clientId}
                className="flex flex-wrap items-center justify-between gap-2.5 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  {member.photoPreviewUrl && (
                    <img
                      src={member.photoPreviewUrl}
                      alt={member.fullName.trim()}
                      className="h-11 w-11 shrink-0 rounded-md border border-brand-border object-cover object-top"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-brand-primary">
                        {member.fullName.trim()}
                      </span>
                      {member.fullNameNe.trim() && (
                        <span className="text-base text-brand-muted">
                          ({member.fullNameNe.trim()})
                        </span>
                      )}
                      {isApplicant && (
                        <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2 py-0.5 text-xs font-semibold text-brand-primary">
                          {t.contribute.applicantBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-brand-muted">
                      {formatGenerationHeader(member.generationNo, language)} ·{' '}
                      {t.contribute.childOfPrefix} {parentName}
                      {member.birthDate.trim() ? ` · ${member.birthDate.trim()}` : ''}
                    </p>
                  </div>
                </div>

                <span className="text-sm text-brand-muted">
                  {t.contribute.livingOptions[member.livingStatus]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Applicant Contact */}
      <section className="rounded-lg border border-brand-border bg-brand-surface p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.reviewContactSection}
          </h3>
          <button
            type="button"
            onClick={() => onJumpToStep(4)}
            className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            {t.contribute.editStepBtn}
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-base text-brand-text">
          <span className="font-medium">{contact.phone.trim()}</span>
          {contact.email.trim() && (
            <span className="text-brand-muted">{contact.email.trim()}</span>
          )}
          {contact.address.trim() && (
            <span className="text-brand-muted">{contact.address.trim()}</span>
          )}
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
