import { getMemberDisplayName, type FamilyMember } from '@/data/demo-family';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';
import type { BirthDatePrecision } from '@/types/database';
import type { ApplicantContact, DraftGenerationMember, LivingStatus } from './types';

interface StepPersonalDetailsProps {
  anchorAncestor: FamilyMember;
  members: DraftGenerationMember[];
  contact: ApplicantContact;
  showValidation: boolean;
  onUpdateMember: (clientId: string, patch: Partial<DraftGenerationMember>) => void;
  onUpdateContact: (patch: Partial<ApplicantContact>) => void;
}

export function StepPersonalDetails({
  anchorAncestor,
  members,
  contact,
  showValidation,
  onUpdateMember,
  onUpdateContact,
}: StepPersonalDetailsProps) {
  const { language, t } = useLanguage();
  const anchorName = getMemberDisplayName(anchorAncestor, language);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim());

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step4Title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          {t.contribute.step4Desc}
        </p>
      </div>

      {/* Per-Generation Detail Cards */}
      <div className="space-y-4">
        {members.map((member, index) => {
          const isApplicant = index === members.length - 1;
          const prev = index > 0 ? members[index - 1] : null;
          const parentName =
            index === 0
              ? anchorName
              : prev?.fullName.trim() || formatGenerationHeader(prev?.generationNo ?? member.generationNo - 1, language);
          const nameInvalid = showValidation && member.fullName.trim().length < 2;

          return (
            <section
              key={member.clientId}
              className={cn(
                'rounded-lg border bg-brand-surface p-5',
                isApplicant ? 'border-brand-accent/70' : 'border-brand-border'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
                <div>
                  <span className="text-sm font-semibold text-brand-primary">
                    {formatGenerationHeader(member.generationNo, language)}
                  </span>
                  <span className="ml-2 text-xs text-brand-muted">
                    · {t.contribute.childOfPrefix} {parentName}
                  </span>
                </div>
                <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                  {isApplicant ? t.contribute.applicantBadge : t.contribute.newGenerationBadge}
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`name-en-${member.clientId}`}
                    className="block text-xs font-medium text-brand-primary"
                  >
                    {t.contribute.fullNameEnLabel} <span className="text-brand-accent">*</span>
                  </label>
                  <input
                    id={`name-en-${member.clientId}`}
                    type="text"
                    required
                    value={member.fullName}
                    onChange={(e) => onUpdateMember(member.clientId, { fullName: e.target.value })}
                    placeholder={t.contribute.fullNameEnPlaceholder}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border bg-brand-bg px-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none',
                      nameInvalid ? 'border-brand-accent ring-1 ring-brand-accent' : 'border-brand-border'
                    )}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`name-ne-${member.clientId}`}
                    className="block text-xs font-medium text-brand-primary"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`birth-${member.clientId}`}
                    className="block text-xs font-medium text-brand-primary"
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
                    className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`precision-${member.clientId}`}
                      className="block text-xs font-medium text-brand-primary"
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
                      className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-2.5 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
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
                      className="block text-xs font-medium text-brand-primary"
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
                      className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-2.5 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
                    >
                      <option value="living">{t.contribute.livingOptions.living}</option>
                      <option value="deceased">{t.contribute.livingOptions.deceased}</option>
                      <option value="unknown">{t.contribute.livingOptions.unknown}</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Applicant Contact Section */}
      <section className="rounded-lg border border-brand-border bg-brand-bg/60 p-5">
        <h3 className="text-sm font-semibold text-brand-primary">
          {t.contribute.applicantContactTitle}
        </h3>
        <p className="mt-1 text-xs text-brand-muted">{t.contribute.applicantContactDesc}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="applicant-email"
              className="block text-xs font-medium text-brand-primary"
            >
              {t.contribute.contactEmailLabel} <span className="text-brand-accent">*</span>
            </label>
            <input
              id="applicant-email"
              type="email"
              required
              value={contact.email}
              onChange={(e) => onUpdateContact({ email: e.target.value })}
              placeholder={t.contribute.contactEmailPlaceholder}
              className={cn(
                'mt-1.5 h-10 w-full rounded-md border bg-brand-surface px-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none',
                showValidation && !emailValid
                  ? 'border-brand-accent ring-1 ring-brand-accent'
                  : 'border-brand-border'
              )}
            />
          </div>

          <div>
            <label
              htmlFor="applicant-phone"
              className="block text-xs font-medium text-brand-primary"
            >
              {t.contribute.contactPhoneLabel}
            </label>
            <input
              id="applicant-phone"
              type="tel"
              value={contact.phone}
              onChange={(e) => onUpdateContact({ phone: e.target.value })}
              placeholder={t.contribute.contactPhonePlaceholder}
              className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
