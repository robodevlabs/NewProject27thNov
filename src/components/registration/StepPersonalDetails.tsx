import * as React from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import { getPublicDisplayName } from '@/lib/genealogy/person-helpers';
import { validateImageFile } from '@/lib/utils/image-upload';
import { isValidPhoneNumber } from '@/schemas/submission';
import type { PublicPerson } from '@/types/genealogy';
import type { BirthDatePrecision } from '@/types/database';
import { cn } from '@/lib/utils/cn';
import type { ApplicantContact, DraftGenerationMember, LivingStatus } from './types';

interface StepPersonalDetailsProps {
  anchorAncestor: PublicPerson | null;
  fallbackAnchorLabel: string;
  members: DraftGenerationMember[];
  contact: ApplicantContact;
  showValidation: boolean;
  onUpdateMember: (clientId: string, patch: Partial<DraftGenerationMember>) => void;
  onUpdateContact: (patch: Partial<ApplicantContact>) => void;
}

export function StepPersonalDetails({
  anchorAncestor,
  fallbackAnchorLabel,
  members,
  contact,
  showValidation,
  onUpdateMember,
  onUpdateContact,
}: StepPersonalDetailsProps) {
  const { language, t } = useLanguage();
  const [photoErrors, setPhotoErrors] = React.useState<Record<string, string>>({});

  const handlePhotoChange = (clientId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file, {
      invalidType: t.contribute.photoInvalidType,
      fileTooLarge: t.contribute.photoTooLarge,
    });
    if (validationError) {
      setPhotoErrors((prev) => ({ ...prev, [clientId]: validationError }));
      e.target.value = '';
      return;
    }

    setPhotoErrors((prev) => {
      const next = { ...prev };
      delete next[clientId];
      return next;
    });

    const existing = members.find((m) => m.clientId === clientId);
    if (existing?.photoPreviewUrl) {
      URL.revokeObjectURL(existing.photoPreviewUrl);
    }

    onUpdateMember(clientId, {
      photoFile: file,
      photoPreviewUrl: URL.createObjectURL(file),
    });
  };

  const handleRemovePhoto = (member: DraftGenerationMember) => {
    if (member.photoPreviewUrl) {
      URL.revokeObjectURL(member.photoPreviewUrl);
    }
    setPhotoErrors((prev) => {
      const next = { ...prev };
      delete next[member.clientId];
      return next;
    });
    onUpdateMember(member.clientId, {
      photoFile: null,
      photoPreviewUrl: null,
    });
  };

  const anchorName = anchorAncestor
    ? getPublicDisplayName(anchorAncestor, language)
    : fallbackAnchorLabel;

  const phoneValid = isValidPhoneNumber(contact.phone);
  const emailTrimmed = contact.email.trim();
  const emailValid =
    emailTrimmed.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step4Title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-brand-muted">
          {t.contribute.step4Desc}
        </p>
      </div>

      {/* Per-Generation Detail Cards */}
      <div className="space-y-5">
        {members.map((member, index) => {
          const isApplicant = index === members.length - 1;
          const prev = index > 0 ? members[index - 1] : null;
          const parentName =
            index === 0
              ? anchorName
              : prev?.fullName.trim() ||
                formatGenerationHeader(prev?.generationNo ?? member.generationNo - 1, language);
          const nameInvalid = showValidation && member.fullName.trim().length < 2;

          return (
            <section
              key={member.clientId}
              className={cn(
                'rounded-lg border bg-brand-surface p-3.5 sm:p-6',
                isApplicant ? 'border-brand-accent/80' : 'border-brand-border'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
                <div>
                  <span className="text-base font-semibold text-brand-primary">
                    {formatGenerationHeader(member.generationNo, language)}
                  </span>
                  <span className="ml-2 text-sm text-brand-muted">
                    · {t.contribute.childOfPrefix} {parentName}
                  </span>
                </div>
                <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                  {isApplicant ? t.contribute.applicantBadge : t.contribute.newGenerationBadge}
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`name-en-${member.clientId}`}
                    className="block text-sm font-semibold text-brand-primary"
                  >
                    {t.contribute.fullNameEnLabel}{' '}
                    <span className="text-brand-accent">*</span>
                  </label>
                  <input
                    id={`name-en-${member.clientId}`}
                    type="text"
                    required
                    value={member.fullName}
                    onChange={(e) => onUpdateMember(member.clientId, { fullName: e.target.value })}
                    placeholder={t.contribute.fullNameEnPlaceholder}
                    className={cn(
                      'mt-1.5 h-11 w-full rounded-md border bg-brand-bg px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12',
                      nameInvalid
                        ? 'border-brand-accent ring-1 ring-brand-accent'
                        : 'border-brand-border'
                    )}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`name-ne-${member.clientId}`}
                    className="block text-sm font-semibold text-brand-primary"
                  >
                    {t.contribute.fullNameNeLabel}
                  </label>
                  <input
                    id={`name-ne-${member.clientId}`}
                    type="text"
                    value={member.fullNameNe}
                    onChange={(e) =>
                      onUpdateMember(member.clientId, { fullNameNe: e.target.value })
                    }
                    placeholder={t.contribute.fullNameNePlaceholder}
                    className="mt-1.5 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`birth-${member.clientId}`}
                    className="block text-sm font-semibold text-brand-primary"
                  >
                    {t.contribute.birthDateLabel}
                  </label>
                  <input
                    id={`birth-${member.clientId}`}
                    type="text"
                    value={member.birthDate}
                    onChange={(e) =>
                      onUpdateMember(member.clientId, { birthDate: e.target.value })
                    }
                    placeholder={t.contribute.birthDatePlaceholder}
                    className="mt-1.5 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`precision-${member.clientId}`}
                      className="block text-sm font-semibold text-brand-primary"
                    >
                      {t.contribute.birthPrecisionLabel}
                    </label>
                    <select
                      id={`precision-${member.clientId}`}
                      value={member.birthDatePrecision}
                      onChange={(e) =>
                        onUpdateMember(member.clientId, {
                          birthDatePrecision: e.target.value as BirthDatePrecision,
                        })
                      }
                      className="mt-1.5 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-base text-brand-text focus:border-brand-primary focus:outline-none sm:h-12 sm:text-sm"
                    >
                      <option value="exact">{t.contribute.precisionOptions.exact}</option>
                      <option value="year">{t.contribute.precisionOptions.year}</option>
                      <option value="approximate">{t.contribute.precisionOptions.approximate}</option>
                      <option value="unknown">{t.contribute.precisionOptions.unknown}</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`status-${member.clientId}`}
                      className="block text-sm font-semibold text-brand-primary"
                    >
                      {t.contribute.livingStatusLabel}
                    </label>
                    <select
                      id={`status-${member.clientId}`}
                      value={member.livingStatus}
                      onChange={(e) =>
                        onUpdateMember(member.clientId, {
                          livingStatus: e.target.value as LivingStatus,
                        })
                      }
                      className="mt-1.5 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-base text-brand-text focus:border-brand-primary focus:outline-none sm:h-12 sm:text-sm"
                    >
                      <option value="living">{t.contribute.livingOptions.living}</option>
                      <option value="deceased">{t.contribute.livingOptions.deceased}</option>
                      <option value="unknown">{t.contribute.livingOptions.unknown}</option>
                    </select>
                  </div>

                  {/* Optional Profile Photograph */}
                  <div className="sm:col-span-2">
                    <span className="block text-sm font-semibold text-brand-primary">
                      {t.contribute.photoLabel}
                    </span>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-md border border-brand-border bg-brand-bg/60 p-2.5">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-brand-border bg-brand-surface">
                        {member.photoPreviewUrl ? (
                          <img
                            src={member.photoPreviewUrl}
                            alt={member.fullName || t.contribute.photoLabel}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-brand-muted">
                            <ImageIcon className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            htmlFor={`photo-${member.clientId}`}
                            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-brand-primary bg-brand-primary px-3.5 text-sm font-medium text-brand-surface hover:bg-brand-primary/90"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {member.photoPreviewUrl
                                ? t.contribute.photoChangeBtn
                                : t.contribute.photoChooseBtn}
                            </span>
                          </label>
                          <input
                            id={`photo-${member.clientId}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handlePhotoChange(member.clientId, e)}
                            className="sr-only"
                          />

                          {member.photoPreviewUrl && (
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(member)}
                              className="inline-flex h-11 items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-muted hover:border-red-300 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.contribute.photoRemoveBtn}</span>
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                          {t.contribute.photoHint}
                        </p>
                      </div>
                    </div>
                    {photoErrors[member.clientId] && (
                      <p className="mt-1 text-xs text-red-700" role="alert">
                        {photoErrors[member.clientId]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Applicant Contact Section — Phone Required, Email Optional */}
      <section className="rounded-lg border border-brand-border bg-brand-bg/60 p-3.5 sm:p-6">
        <h3 className="text-base font-semibold text-brand-primary">
          {t.contribute.applicantContactTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted">
          {t.contribute.applicantContactDesc}
        </p>

        <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="applicant-phone"
              className="block text-sm font-semibold text-brand-primary"
            >
              {t.contribute.contactPhoneLabel}{' '}
              <span className="text-brand-accent">*</span>
            </label>
            <input
              id="applicant-phone"
              type="tel"
              required
              value={contact.phone}
              onChange={(e) => onUpdateContact({ phone: e.target.value })}
              placeholder={t.contribute.contactPhonePlaceholder}
              className={cn(
                'mt-1.5 h-11 w-full rounded-md border bg-brand-surface px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12',
                showValidation && !phoneValid
                  ? 'border-brand-accent ring-1 ring-brand-accent'
                  : 'border-brand-border'
              )}
            />
          </div>

          <div>
            <label
              htmlFor="applicant-email"
              className="block text-sm font-semibold text-brand-primary"
            >
              {t.contribute.contactEmailLabel}
            </label>
            <input
              id="applicant-email"
              type="email"
              value={contact.email}
              onChange={(e) => onUpdateContact({ email: e.target.value })}
              placeholder={t.contribute.contactEmailPlaceholder}
              className={cn(
                'mt-1.5 h-11 w-full rounded-md border bg-brand-surface px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12',
                showValidation && !emailValid
                  ? 'border-brand-accent ring-1 ring-brand-accent'
                  : 'border-brand-border'
              )}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="applicant-address"
              className="block text-sm font-semibold text-brand-primary"
            >
              {t.contribute.contactAddressLabel}
            </label>
            <input
              id="applicant-address"
              type="text"
              value={contact.address}
              onChange={(e) => onUpdateContact({ address: e.target.value })}
              placeholder={t.contribute.contactAddressPlaceholder}
              className="mt-1.5 h-11 w-full rounded-md border border-brand-border bg-brand-surface px-3.5 text-base text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none sm:h-12"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
