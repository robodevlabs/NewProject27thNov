import * as React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { formatSiblingPosition, useLanguage } from '@/hooks/use-language';
import { isSupabaseConfigured } from '@/lib/config/env';
import { optimizePortraitImage } from '@/lib/utils/image-upload';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import {
  listApprovedPersons,
  peekApprovedPersons,
} from '@/services/persons.service';
import { uploadPendingRegistrationPhoto } from '@/services/storage.service';
import { createSubmission } from '@/services/submissions.service';
import {
  buildChildrenMap,
  buildPersonMap,
  findRootPerson,
} from '@/lib/genealogy/person-helpers';
import { isValidPhoneNumber } from '@/schemas/submission';
import type { PublicPerson } from '@/types/genealogy';
import { StepAncestorSelect } from './StepAncestorSelect';
import { StepBranchSelect } from './StepBranchSelect';
import { StepMissingGenerations } from './StepMissingGenerations';
import { StepPersonalDetails } from './StepPersonalDetails';
import { StepProgressBar } from './StepProgressBar';
import { StepReviewSubmit } from './StepReviewSubmit';
import type { ApplicantContact, DraftGenerationMember, RegistrationStep } from './types';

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

interface ContributePageViewProps {
  embedded?: boolean;
  personsOverride?: PublicPerson[];
}

export function ContributePageView({
  embedded = false,
  personsOverride,
}: ContributePageViewProps) {
  const { language, t } = useLanguage();

  const [persons, setPersons] = React.useState<PublicPerson[]>(personsOverride ?? []);
  const [loadingPersons, setLoadingPersons] = React.useState(personsOverride === undefined);

  const [currentStep, setCurrentStep] = React.useState<RegistrationStep>(1);
  const [maxCompletedStep, setMaxCompletedStep] = React.useState<number>(0);

  // Step 1 & 2 state
  const [selectedBranchIndex, setSelectedBranchIndex] = React.useState<number | null>(null);
  const [ancestorChain, setAncestorChain] = React.useState<string[]>([]);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [showStep4Validation, setShowStep4Validation] = React.useState(false);

  // Step 3 & 4 state
  const [members, setMembers] = React.useState<DraftGenerationMember[]>([]);
  const [contact, setContact] = React.useState<ApplicantContact>({
    phone: '',
    email: '',
    address: '',
  });

  // Step 5 submission state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submittedRefId, setSubmittedRefId] = React.useState<string | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (personsOverride !== undefined) return;
    const cached = peekApprovedPersons();
    if (cached) {
      setPersons(cached);
      setLoadingPersons(false);
    }
  }, [personsOverride]);

  React.useEffect(() => {
    if (personsOverride !== undefined) {
      setPersons(personsOverride);
      setLoadingPersons(false);
      return;
    }
    let mounted = true;
    if (!peekApprovedPersons()) setLoadingPersons(true);
    listApprovedPersons()
      .then((list) => {
        if (!mounted) return;
        setPersons(list);
        setLoadingPersons(false);
      })
      .catch(() => {
        if (!mounted) return;
        setPersons([]);
        setLoadingPersons(false);
      });
    return () => {
      mounted = false;
    };
  }, [personsOverride]);

  const personMap = React.useMemo(() => buildPersonMap(persons), [persons]);
  const childrenMap = React.useMemo(() => buildChildrenMap(persons), [persons]);
  const rootAncestor = React.useMemo(() => findRootPerson(persons), [persons]);
  const gen20Branches = React.useMemo(
    () =>
      persons
        .filter((p) => p.generation_number === 20)
        .sort((a, b) => {
          const sa = a.sibling_order ?? Number.MAX_SAFE_INTEGER;
          const sb = b.sibling_order ?? Number.MAX_SAFE_INTEGER;
          if (sa !== sb) return sa - sb;
          return a.full_name.localeCompare(b.full_name);
        }),
    [persons]
  );

  const selectedBranchId = ancestorChain[0] ?? null;
  const anchorAncestorId = ancestorChain[ancestorChain.length - 1] ?? null;
  const anchorAncestor = anchorAncestorId ? personMap.get(anchorAncestorId) ?? null : null;

  const fallbackAnchorGen = selectedBranchIndex !== null ? 20 : 19;
  const fallbackAnchorLabel =
    selectedBranchIndex !== null
      ? formatSiblingPosition(selectedBranchIndex, 6, language)
      : t.home.sirapatiTitle;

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

  const handleSelectBranch = (branchId: string | null, branchIndex: number) => {
    setStepError(null);
    setSelectedBranchIndex(branchIndex);
    if (branchId) {
      if (branchId !== selectedBranchId) {
        setAncestorChain([branchId]);
      }
    } else {
      setAncestorChain([]);
    }
  };

  const handleChangeAncestorChain = (nextChain: string[]) => {
    setStepError(null);
    setAncestorChain(nextChain);
  };

  const handleAddGeneration = () => {
    const baseGen = anchorAncestor?.generation_number ?? fallbackAnchorGen;
    setMembers((prev) => {
      const nextGen =
        prev.length > 0
          ? (prev[prev.length - 1]?.generationNo ?? baseGen) + 1
          : baseGen + 1;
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
      if (selectedBranchIndex === null) {
        setStepError(t.contribute.selectBranchError);
        return;
      }
      setMaxCompletedStep((m) => Math.max(m, 1));
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      if (selectedBranchId) {
        const branchHasChildren = (childrenMap.get(selectedBranchId) ?? []).length > 0;
        if (branchHasChildren && ancestorChain.length < 2) {
          setStepError(t.contribute.selectAncestorError);
          return;
        }
      }
      const anchorGen = anchorAncestor?.generation_number ?? fallbackAnchorGen;
      syncMembersToAnchor(anchorGen);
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
      if (!isValidPhoneNumber(contact.phone)) {
        setStepError(t.contribute.invalidPhoneError);
        return;
      }
      const emailTrimmed = contact.email.trim();
      if (emailTrimmed.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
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
    if (members.length === 0) return;
    const applicant = members[members.length - 1];
    if (!applicant) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const targetParentUuid = anchorAncestor?.id ?? null;
      const selectedGen21Id = ancestorChain[1] ?? null;
      const selectedGen22Id = ancestorChain[2] ?? null;

      if (!isSupabaseConfigured()) {
        throw new Error(t.contribute.submitErrorFallback);
      }

      // Upload optional member photographs into the private pending-member-photos bucket
      const pendingPhotoPaths: Array<string | null> = [];
      for (const member of members) {
        if (!member.photoFile) {
          pendingPhotoPaths.push(null);
          continue;
        }
        try {
          const optimized = await optimizePortraitImage(member.photoFile);
          const uploaded = await uploadPendingRegistrationPhoto(optimized);
          pendingPhotoPaths.push(uploaded.path);
        } catch {
          throw new Error(t.contribute.photoUploadError);
        }
      }

      const submission = await createSubmission({
        submitterName: applicant.fullName.trim(),
        submitterNameNe: applicant.fullNameNe.trim() || null,
        submitterEmail: contact.email.trim() || null,
        submitterPhone: contact.phone.trim(),
        submitterAddress: contact.address.trim() || null,
        targetParentPersonId: targetParentUuid,
        selectedBranchIndex,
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
          pendingPhotoPath: pendingPhotoPaths[index] ?? null,
          contactEmail:
            index === members.length - 1 ? contact.email.trim() || null : null,
          contactPhone:
            index === members.length - 1 ? contact.phone.trim() : null,
        })),
      });
      setSubmittedRefId(submission.id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.contribute.submitErrorFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    for (const member of members) {
      if (member.photoPreviewUrl) {
        URL.revokeObjectURL(member.photoPreviewUrl);
      }
    }
    setCurrentStep(1);
    setMaxCompletedStep(0);
    setSelectedBranchIndex(null);
    setAncestorChain([]);
    setMembers([]);
    setContact({ phone: '', email: '', address: '' });
    setStepError(null);
    setSubmitError(null);
    setSubmittedRefId(null);
    setShowStep4Validation(false);
  };

  const containerClass = embedded
    ? 'mx-auto max-w-4xl'
    : 'mx-auto max-w-4xl px-3.5 py-6 sm:px-6 sm:py-12 lg:px-8';

  if (submittedRefId) {
    return (
      <div className={containerClass}>
        <div className="rounded-xl border border-brand-border bg-brand-surface p-5 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-brand-accent/40 bg-brand-accent/10 text-brand-accent">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-brand-primary sm:text-3xl">
            {t.contribute.submittedTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-brand-muted">
            {t.contribute.submittedDesc}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-12 items-center justify-center rounded-md border border-brand-border bg-brand-surface px-5 text-base font-medium text-brand-primary hover:border-brand-accent"
            >
              {t.contribute.registerAnotherBtn}
            </button>
            <a
              href={PUBLIC_ROUTES.familyTree}
              className="inline-flex h-12 items-center justify-center rounded-md bg-brand-primary px-6 text-base font-medium text-brand-surface no-underline hover:bg-brand-primary/90"
            >
              {t.contribute.viewTreeBtn}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      {/* Section / Page Header */}
      <header className="border-b border-brand-border pb-4 sm:pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          {t.contribute.eyebrow}
        </p>
        {embedded ? (
          <h2 className="font-editorial mt-1.5 text-2xl font-medium tracking-tight text-brand-primary sm:mt-2 sm:text-4xl">
            {t.contribute.title}
          </h2>
        ) : (
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-brand-primary sm:mt-2 sm:text-4xl">
            {t.contribute.title}
          </h1>
        )}
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-brand-muted sm:mt-2.5 sm:text-base">
          {t.contribute.subtitle}
        </p>
      </header>

      {/* Multi-Step Progress Indicator */}
      <div className="mt-4 sm:mt-6">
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
      <div className="mt-4 rounded-xl border border-brand-border bg-brand-surface p-3.5 sm:mt-6 sm:p-8">
        {currentStep === 1 && (
          <StepBranchSelect
            rootAncestor={rootAncestor}
            branches={gen20Branches}
            childrenMap={childrenMap}
            selectedBranchId={selectedBranchId}
            selectedBranchIndex={selectedBranchIndex}
            loading={loadingPersons}
            onSelectBranch={handleSelectBranch}
          />
        )}

        {currentStep === 2 && (
          <StepAncestorSelect
            personMap={personMap}
            childrenMap={childrenMap}
            selectedBranchIndex={selectedBranchIndex}
            selectedAncestorChain={ancestorChain}
            onChangeChain={handleChangeAncestorChain}
          />
        )}

        {currentStep === 3 && (
          <StepMissingGenerations
            anchorAncestor={anchorAncestor}
            fallbackAnchorLabel={fallbackAnchorLabel}
            fallbackAnchorGen={fallbackAnchorGen}
            members={members}
            onAddGeneration={handleAddGeneration}
            onRemoveLastGeneration={handleRemoveLastGeneration}
          />
        )}

        {currentStep === 4 && (
          <StepPersonalDetails
            anchorAncestor={anchorAncestor}
            fallbackAnchorLabel={fallbackAnchorLabel}
            members={members}
            contact={contact}
            showValidation={showStep4Validation}
            onUpdateMember={handleUpdateMember}
            onUpdateContact={handleUpdateContact}
          />
        )}

        {currentStep === 5 && (
          <StepReviewSubmit
            personMap={personMap}
            anchorAncestor={anchorAncestor}
            fallbackAnchorLabel={fallbackAnchorLabel}
            fallbackAnchorGen={fallbackAnchorGen}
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
            className="mt-5 rounded-md border border-brand-accent bg-brand-accent/10 px-4 py-3 text-sm font-medium text-brand-primary"
          >
            {stepError}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-5 flex items-center justify-between border-t border-brand-border pt-4 sm:mt-8 sm:pt-6">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1 || isSubmitting}
            className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-border bg-brand-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:border-brand-accent disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:px-5 sm:text-base"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.contribute.backBtn}
          </button>

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-5 text-sm font-semibold text-brand-surface transition-colors hover:bg-brand-primary/90 sm:h-12 sm:px-6 sm:text-base"
            >
              {t.contribute.continueBtn}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-6 text-sm font-semibold text-brand-surface transition-colors hover:bg-brand-primary/90 disabled:opacity-60 sm:h-12 sm:px-7 sm:text-base"
            >
              {isSubmitting ? t.contribute.submittingBtn : t.contribute.submitBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
