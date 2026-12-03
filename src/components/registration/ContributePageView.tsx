import * as React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { getDemoChildren, getDemoMemberById } from '@/data/demo-family';
import { useLanguage } from '@/hooks/use-language';
import { isSupabaseConfigured } from '@/lib/config/env';
import { createSubmission } from '@/services/submissions.service';
import { StepAncestorSelect } from './StepAncestorSelect';
import { StepBranchSelect } from './StepBranchSelect';
import { StepMissingGenerations } from './StepMissingGenerations';
import { StepPersonalDetails } from './StepPersonalDetails';
import { StepProgressBar } from './StepProgressBar';
import { StepReviewSubmit } from './StepReviewSubmit';
import type { ApplicantContact, DraftGenerationMember, RegistrationStep } from './types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createDraftMember(generationNo: number): DraftGenerationMember {
  return {
    clientId: crypto.randomUUID(),
    generationNo,
    fullName: '',
    fullNameNe: '',
    birthDate: '',
    birthDatePrecision: 'unknown',
    livingStatus: 'living',
  };
}

export function ContributePageView() {
  const { t } = useLanguage();

  const [currentStep, setCurrentStep] = React.useState<RegistrationStep>(1);
  const [maxCompletedStep, setMaxCompletedStep] = React.useState<number>(0);

  // Step 1 & 2 state: ordered IDs starting at selected 20th-gen branch
  const [ancestorChain, setAncestorChain] = React.useState<string[]>([]);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [showStep4Validation, setShowStep4Validation] = React.useState(false);

  // Step 3 & 4 state
  const [members, setMembers] = React.useState<DraftGenerationMember[]>([]);
  const [contact, setContact] = React.useState<ApplicantContact>({ email: '', phone: '' });

  // Step 5 submission state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submittedRefId, setSubmittedRefId] = React.useState<string | null>(null);

  const selectedBranchId = ancestorChain[0] ?? null;
  const anchorAncestorId = ancestorChain[ancestorChain.length - 1] ?? null;
  const anchorAncestor = anchorAncestorId ? getDemoMemberById(anchorAncestorId) : undefined;

  // Ensure Step 3 always starts with at least 1 generation directly below anchorAncestor
  const syncMembersToAnchor = React.useCallback((anchorGen: number) => {
    setMembers((prev) => {
      const startGen = anchorGen + 1;
      if (prev.length === 0) {
        return [createDraftMember(startGen)];
      }
      return prev.map((item, index) => ({
        ...item,
        generationNo: startGen + index,
      }));
    });
  }, []);

  const handleSelectBranch = (branchId: string) => {
    setStepError(null);
    if (branchId !== selectedBranchId) {
      setAncestorChain([branchId]);
    }
  };

  const handleChangeAncestorChain = (nextChain: string[]) => {
    setStepError(null);
    setAncestorChain(nextChain);
  };

  const handleAddGeneration = () => {
    if (!anchorAncestor) return;
    setMembers((prev) => {
      const nextGen =
        prev.length > 0
          ? (prev[prev.length - 1]?.generationNo ?? anchorAncestor.generationNo) + 1
          : anchorAncestor.generationNo + 1;
      return [...prev, createDraftMember(nextGen)];
    });
  };

  const handleRemoveLastGeneration = () => {
    setMembers((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const handleUpdateMember = (clientId: string, patch: Partial<DraftGenerationMember>) => {
    setMembers((prev) =>
      prev.map((m) => (m.clientId === clientId ? { ...m, ...patch } : m))
    );
  };

  const handleUpdateContact = (patch: Partial<ApplicantContact>) => {
    setContact((prev) => ({ ...prev, ...patch }));
  };

  const handleContinue = () => {
    setStepError(null);

    if (currentStep === 1) {
      if (!selectedBranchId) {
        setStepError(t.contribute.selectBranchError);
        return;
      }
      setMaxCompletedStep((m) => Math.max(m, 1));
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      if (!anchorAncestor) {
        setStepError(t.contribute.selectAncestorError);
        return;
      }
      // If 20th-gen branch has recorded 21st-gen children and none was selected yet, require selecting 21st-gen
      const branchHasChildren = selectedBranchId
        ? getDemoChildren(selectedBranchId).length > 0
        : false;
      if (branchHasChildren && ancestorChain.length < 2) {
        setStepError(t.contribute.selectAncestorError);
        return;
      }
      syncMembersToAnchor(anchorAncestor.generationNo);
      setMaxCompletedStep((m) => Math.max(m, 2));
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      setMaxCompletedStep((m) => Math.max(m, 3));
      setShowStep4Validation(false);
      setCurrentStep(4);
      return;
    }

    if (currentStep === 4) {
      setShowStep4Validation(true);
      const hasInvalidName = members.some((m) => m.fullName.trim().length < 2);
      if (hasInvalidName) {
        setStepError(t.contribute.requiredFieldError);
        return;
      }
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim());
      if (!emailValid) {
        setStepError(t.contribute.invalidEmailError);
        return;
      }
      setMaxCompletedStep((m) => Math.max(m, 4));
      setCurrentStep(5);
    }
  };

  const handleBack = () => {
    setStepError(null);
    if (currentStep > 1) {
      setCurrentStep((s) => (s - 1) as RegistrationStep);
    }
  };

  const handleSubmit = async () => {
    if (!anchorAncestor || members.length === 0) return;

    const applicant = members[members.length - 1];
    if (!applicant) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const targetParentUuid = UUID_REGEX.test(anchorAncestor.id) ? anchorAncestor.id : null;
      const selectedBranch = selectedBranchId ? getDemoMemberById(selectedBranchId) : undefined;
      const selectedGen21Id =
        ancestorChain[1] && UUID_REGEX.test(ancestorChain[1]) ? ancestorChain[1] : null;
      const selectedGen22Id =
        ancestorChain[2] && UUID_REGEX.test(ancestorChain[2]) ? ancestorChain[2] : null;

      if (isSupabaseConfigured()) {
        const submission = await createSubmission({
          submitterName: applicant.fullName.trim(),
          submitterNameNe: applicant.fullNameNe.trim() || null,
          submitterEmail: contact.email.trim(),
          submitterPhone: contact.phone.trim() || null,
          targetParentPersonId: targetParentUuid,
          selectedBranchIndex: selectedBranch?.branchIndex ?? null,
          selectedGen21PersonId: selectedGen21Id,
          selectedGen22PersonId: selectedGen22Id,
          members: members.map((member, index) => ({
            fullName: member.fullName.trim(),
            fullNameNe: member.fullNameNe.trim() || null,
            generationNumber: member.generationNo,
            parentPersonId: index === 0 ? targetParentUuid : null,
            birthDate: member.birthDate.trim() || null,
            birthDatePrecision: member.birthDatePrecision,
            isLiving:
              member.livingStatus === 'living'
                ? true
                : member.livingStatus === 'deceased'
                ? false
                : null,
            contactEmail: index === members.length - 1 ? contact.email.trim() : null,
            contactPhone:
              index === members.length - 1 ? contact.phone.trim() || null : null,
          })),
        });
        setSubmittedRefId(submission.id);
      } else {
        setSubmittedRefId(crypto.randomUUID());
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.contribute.submitErrorFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(1);
    setMaxCompletedStep(0);
    setAncestorChain([]);
    setMembers([]);
    setContact({ email: '', phone: '' });
    setStepError(null);
    setSubmitError(null);
    setSubmittedRefId(null);
    setShowStep4Validation(false);
  };

  if (submittedRefId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-brand-border bg-brand-surface p-8 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-brand-accent/40 bg-brand-accent/10 text-brand-accent">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-brand-primary sm:text-3xl">
            {t.contribute.submittedTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-brand-muted">
            {t.contribute.submittedDesc}
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-md border border-brand-border bg-brand-bg px-4 py-2 text-xs">
            <span className="text-brand-muted">{t.contribute.submissionRefLabel}:</span>
            <code className="font-mono font-semibold text-brand-primary">
              {submittedRefId.slice(0, 8).toUpperCase()}
            </code>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center justify-center rounded-md border border-brand-border bg-brand-surface px-4 text-sm font-medium text-brand-primary hover:border-brand-accent"
            >
              {t.contribute.registerAnotherBtn}
            </button>
            <a
              href={PUBLIC_ROUTES.familyTree}
              className="inline-flex h-10 items-center justify-center rounded-md bg-brand-primary px-5 text-sm font-medium text-brand-surface no-underline hover:bg-brand-primary/90"
            >
              {t.contribute.viewTreeBtn}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Header */}
      <header className="border-b border-brand-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          {t.contribute.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
          {t.contribute.title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
          {t.contribute.subtitle}
        </p>
      </header>

      {/* Multi-Step Progress Indicator */}
      <div className="mt-6">
        <StepProgressBar
          currentStep={currentStep}
          maxCompletedStep={maxCompletedStep}
          onStepClick={(step) => {
            setStepError(null);
            setCurrentStep(step);
          }}
        />
      </div>

      {/* Active Step Card */}
      <main className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-5 sm:p-8">
        {currentStep === 1 && (
          <StepBranchSelect
            selectedBranchId={selectedBranchId}
            onSelectBranch={handleSelectBranch}
          />
        )}

        {currentStep === 2 && (
          <StepAncestorSelect
            selectedAncestorChain={ancestorChain}
            onChangeChain={handleChangeAncestorChain}
          />
        )}

        {currentStep === 3 && anchorAncestor && (
          <StepMissingGenerations
            anchorAncestor={anchorAncestor}
            members={members}
            onAddGeneration={handleAddGeneration}
            onRemoveLastGeneration={handleRemoveLastGeneration}
          />
        )}

        {currentStep === 4 && anchorAncestor && (
          <StepPersonalDetails
            anchorAncestor={anchorAncestor}
            members={members}
            contact={contact}
            showValidation={showStep4Validation}
            onUpdateMember={handleUpdateMember}
            onUpdateContact={handleUpdateContact}
          />
        )}

        {currentStep === 5 && anchorAncestor && (
          <StepReviewSubmit
            anchorAncestor={anchorAncestor}
            members={members}
            contact={contact}
            submitError={submitError}
            onJumpToStep={(step) => {
              setStepError(null);
              setCurrentStep(step);
            }}
          />
        )}

        {stepError && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-brand-accent bg-brand-accent/10 px-4 py-2.5 text-xs font-medium text-brand-primary"
          >
            {stepError}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-brand-border pt-5">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1 || isSubmitting}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-border bg-brand-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:border-brand-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.contribute.backBtn}
          </button>

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-5 text-sm font-medium text-brand-surface transition-colors hover:bg-brand-primary/90"
            >
              {t.contribute.continueBtn}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-5 text-sm font-medium text-brand-surface transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? t.contribute.submittingBtn : t.contribute.submitBtn}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
