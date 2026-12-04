import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Phone,
  Save,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { DetailPageSkeleton } from '@/components/admin/AdminSkeletons';
import {
  approveSubmission,
  getApprovedPhotoUrl,
  getSubmissionById,
  getSubmissionPhotoUrl,
  saveSubmissionVerificationNote,
  transitionSubmissionStatus,
  updateSubmissionAdmin,
  updateSubmissionMemberAdmin,
  uploadSubmissionMemberPhoto,
  type SubmissionDetail,
} from '@/services/admin.service';
import type { BirthDatePrecision } from '@/types/database';
import type { PublicPerson, SubmissionMember } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

interface AdminSubmissionDetailViewProps {
  currentPath: string;
}

interface MemberDraftState {
  full_name: string;
  full_name_ne: string;
  generation_number: string;
  bansha_number: string;
  birth_date: string;
  birth_date_precision: BirthDatePrecision;
  gender: string;
  is_living: 'true' | 'false' | 'unknown';
  parent_ref: string;
  pending_photo_path: string;
  biography_summary: string;
  notes: string;
}

export function AdminSubmissionDetailView({ currentPath }: AdminSubmissionDetailViewProps) {
  const { language, t } = useLanguage();
  const d = t.admin.submissions.detail;

  const [submissionId, setSubmissionId] = React.useState('');
  const [detail, setDetail] = React.useState<SubmissionDetail | null>(null);
  const [photoUrls, setPhotoUrls] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  // Applicant editing
  const [editingApplicant, setEditingApplicant] = React.useState(false);
  const [applicantDraft, setApplicantDraft] = React.useState({
    submitter_name: '',
    submitter_name_ne: '',
    submitter_email: '',
    submitter_phone: '',
    submitter_address: '',
  });
  const [savingApplicant, setSavingApplicant] = React.useState(false);

  // Internal verification note
  const [verificationNote, setVerificationNote] = React.useState('');
  const [savingNote, setSavingNote] = React.useState(false);

  // Proposed member editing
  const [editingMemberId, setEditingMemberId] = React.useState<string | null>(null);
  const [memberDraft, setMemberDraft] = React.useState<MemberDraftState | null>(null);
  const [savingMember, setSavingMember] = React.useState(false);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);

  // Action modals
  const [modalMode, setModalMode] = React.useState<'approve' | 'reject' | null>(null);
  const [modalText, setModalText] = React.useState('');
  const [submittingAction, setSubmittingAction] = React.useState(false);

  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id') ?? '';
    setSubmissionId(id);
  }, []);

  const loadDetail = React.useCallback(
    async (id: string) => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      const res = await getSubmissionById(id);
      if (!res) {
        setError(t.admin.errorLoadingData);
        setDetail(null);
        setLoading(false);
        return;
      }

      setDetail(res);
      setVerificationNote(res.reviewer_notes ?? '');
      setApplicantDraft({
        submitter_name: res.submitter_name,
        submitter_name_ne: res.submitter_name_ne ?? '',
        submitter_email: res.submitter_email ?? '',
        submitter_phone: res.submitter_phone ?? '',
        submitter_address: res.submitter_address ?? '',
      });

      // Resolve signed URLs for pending photos (or public URLs if already approved)
      const urlMap: Record<string, string> = {};
      await Promise.all(
        res.members.map(async (m) => {
          if (res.status === 'approved' && m.pending_photo_path) {
            urlMap[m.id] = getApprovedPhotoUrl(m.pending_photo_path);
          } else if (m.pending_photo_path) {
            const signed = await getSubmissionPhotoUrl(m.pending_photo_path);
            if (signed) urlMap[m.id] = signed;
          }
        })
      );
      setPhotoUrls(urlMap);
      setLoading(false);
    },
    [t.admin.errorLoadingData]
  );

  React.useEffect(() => {
    if (submissionId) {
      loadDetail(submissionId);
    }
  }, [submissionId, loadDetail]);

  const orderedMembers = React.useMemo(() => {
    if (!detail) return [];
    return [...detail.members].sort((a, b) => {
      const ga = a.generation_number ?? 999;
      const gb = b.generation_number ?? 999;
      if (ga !== gb) return ga - gb;
      return a.created_at.localeCompare(b.created_at);
    });
  }, [detail]);

  const validationIssues = React.useMemo(() => {
    if (!detail) return [];
    const issues: string[] = [];
    if (orderedMembers.length === 0) {
      issues.push(d.validationMemberCount(0));
      return issues;
    }
    if (orderedMembers.some((m) => m.full_name.trim().length < 2)) {
      issues.push(d.validationNameMissing);
    }
    if (orderedMembers.some((m) => m.generation_number == null)) {
      issues.push(d.validationGenerationMissing);
    }
    if (detail.approved_persons_exist && !detail.parent_person) {
      issues.push(d.validationNoAnchor);
    }
    for (let i = 1; i < orderedMembers.length; i++) {
      const prev = orderedMembers[i - 1]?.generation_number;
      const curr = orderedMembers[i]?.generation_number;
      if (prev != null && curr != null && curr - prev !== 1) {
        issues.push(d.validationContinuity);
        break;
      }
    }
    if (detail.parent_person && orderedMembers[0]?.generation_number != null) {
      if (orderedMembers[0].generation_number !== detail.parent_person.generation_number + 1) {
        issues.push(d.validationContinuity);
      }
    }
    return issues;
  }, [detail, orderedMembers, d]);

  const canModify = detail !== null && detail.status !== 'approved' && detail.status !== 'rejected';

  const getDisplayName = (p: Pick<PublicPerson | SubmissionMember, 'full_name' | 'full_name_ne'>) =>
    language === 'ne' && p.full_name_ne?.trim() ? p.full_name_ne.trim() : p.full_name;

  const handleSaveApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingApplicant(true);
    setError(null);
    setFeedback(null);
    const { error: err } = await updateSubmissionAdmin(detail.id, {
      submitter_name: applicantDraft.submitter_name.trim(),
      submitter_name_ne: applicantDraft.submitter_name_ne.trim() || null,
      submitter_email: applicantDraft.submitter_email.trim(),
      submitter_phone: applicantDraft.submitter_phone.trim() || null,
      submitter_address: applicantDraft.submitter_address.trim() || null,
    });
    setSavingApplicant(false);
    if (err) {
      setError(err);
      return;
    }
    setEditingApplicant(false);
    setFeedback(d.applicantSaved);
    await loadDetail(detail.id);
  };

  const handleSaveNote = async () => {
    if (!detail) return;
    setSavingNote(true);
    setError(null);
    setFeedback(null);
    const { error: err } = await saveSubmissionVerificationNote(detail.id, verificationNote.trim());
    setSavingNote(false);
    if (err) {
      setError(err);
      return;
    }
    setFeedback(d.noteSaved);
    await loadDetail(detail.id);
  };

  const startEditMember = (m: SubmissionMember) => {
    setEditingMemberId(m.id);
    const parentRef = m.parent_submission_member_id
      ? `member:${m.parent_submission_member_id}`
      : m.parent_person_id
        ? `person:${m.parent_person_id}`
        : '';
    setMemberDraft({
      full_name: m.full_name,
      full_name_ne: m.full_name_ne ?? '',
      generation_number: m.generation_number != null ? String(m.generation_number) : '',
      bansha_number: m.bansha_number ?? '',
      birth_date: m.birth_date ?? '',
      birth_date_precision: m.birth_date_precision ?? 'unknown',
      gender: m.gender ?? '',
      is_living: m.is_living === true ? 'true' : m.is_living === false ? 'false' : 'unknown',
      parent_ref: parentRef,
      pending_photo_path: m.pending_photo_path ?? '',
      biography_summary: m.biography_summary ?? '',
      notes: m.notes ?? '',
    });
  };

  const handlePhotoUpload = async (memberId: string, file: File | undefined) => {
    if (!file || !detail) return;
    setUploadingPhoto(true);
    setError(null);
    const { path, error: err } = await uploadSubmissionMemberPhoto(detail.id, memberId, file);
    setUploadingPhoto(false);
    if (err || !path) {
      setError(err ?? 'Failed to upload photo.');
      return;
    }
    setMemberDraft((prev) => (prev ? { ...prev, pending_photo_path: path } : prev));
    const signed = await getSubmissionPhotoUrl(path);
    if (signed) {
      setPhotoUrls((prev) => ({ ...prev, [memberId]: signed }));
    }
  };

  const handleSaveMember = async (memberId: string) => {
    if (!detail || !memberDraft) return;
    setSavingMember(true);
    setError(null);
    setFeedback(null);

    let parent_person_id: string | null = null;
    let parent_submission_member_id: string | null = null;
    if (memberDraft.parent_ref.startsWith('person:')) {
      parent_person_id = memberDraft.parent_ref.slice('person:'.length) || null;
    } else if (memberDraft.parent_ref.startsWith('member:')) {
      parent_submission_member_id = memberDraft.parent_ref.slice('member:'.length) || null;
    }

    const genNum = Number(memberDraft.generation_number);
    const { error: err } = await updateSubmissionMemberAdmin(detail.id, memberId, {
      full_name: memberDraft.full_name.trim(),
      full_name_ne: memberDraft.full_name_ne.trim() || null,
      generation_number: Number.isFinite(genNum) && genNum > 0 ? genNum : null,
      bansha_number: memberDraft.bansha_number.trim() || null,
      birth_date: memberDraft.birth_date.trim() || null,
      birth_date_precision: memberDraft.birth_date_precision,
      gender: memberDraft.gender.trim() || null,
      is_living:
        memberDraft.is_living === 'true'
          ? true
          : memberDraft.is_living === 'false'
            ? false
            : null,
      parent_person_id,
      parent_submission_member_id,
      pending_photo_path: memberDraft.pending_photo_path.trim() || null,
      biography_summary: memberDraft.biography_summary.trim() || null,
      notes: memberDraft.notes.trim() || null,
    });

    setSavingMember(false);
    if (err) {
      setError(err);
      return;
    }
    setEditingMemberId(null);
    setMemberDraft(null);
    setFeedback(d.memberSaved);
    await loadDetail(detail.id);
  };

  const handleMarkUnderReview = async () => {
    if (!detail) return;
    setSubmittingAction(true);
    setError(null);
    setFeedback(null);
    const { error: err } = await transitionSubmissionStatus(detail.id, 'under_review');
    setSubmittingAction(false);
    if (err) {
      setError(err);
      return;
    }
    setFeedback(d.underReviewSuccess);
    await loadDetail(detail.id);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !modalMode) return;
    setSubmittingAction(true);
    setError(null);
    setFeedback(null);

    if (modalMode === 'approve') {
      const { error: err } = await approveSubmission(
        detail.id,
        modalText.trim() || verificationNote.trim() || undefined
      );
      setSubmittingAction(false);
      if (err) {
        setError(err);
        return;
      }
      setFeedback(d.approvedSuccess);
    } else if (modalMode === 'reject') {
      if (!modalText.trim()) {
        setSubmittingAction(false);
        return;
      }
      const { error: err } = await transitionSubmissionStatus(
        detail.id,
        'rejected',
        modalText.trim()
      );
      setSubmittingAction(false);
      if (err) {
        setError(err);
        return;
      }
      setFeedback(d.rejectedSuccess);
    }

    setModalMode(null);
    setModalText('');
    await loadDetail(detail.id);
  };

  const branchNumber =
    detail?.selected_branch_index ?? detail?.parent_person?.branch_index ?? null;

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href={ADMIN_ROUTES.submissions}
              className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary hover:text-brand-accent"
            >
              {d.backToList}
            </a>
            <h1 className="mt-1 text-xl font-bold text-brand-primary sm:text-2xl">{d.title}</h1>
          </div>

          {detail && (
            <span
              className={cn(
                'inline-flex rounded-sm border px-3 py-1 text-xs font-semibold',
                detail.status === 'approved' &&
                'border-brand-primary/25 bg-brand-primary/10 text-brand-primary',
                detail.status === 'rejected' && 'border-red-200 bg-red-50 text-red-700',
                detail.status !== 'approved' &&
                detail.status !== 'rejected' &&
                'border-brand-accent/40 bg-brand-accent/15 text-brand-primary'
              )}
            >
              {(t.admin.statusLabels as Record<string, string>)[detail.status] ?? detail.status}
            </span>
          )}
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
        {feedback && (
          <div className="flex items-center gap-2 rounded-md border border-brand-primary/25 bg-brand-primary/10 px-4 py-2.5 text-xs font-medium text-brand-primary">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <DetailPageSkeleton />
        ) : !detail ? (
          <div className="rounded-lg border border-brand-border bg-brand-surface p-6 text-center text-sm text-brand-muted sm:p-8">
            {t.admin.emptyState}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Applicant Info + Manual Phone Verification */}
            <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
              <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                    {d.applicantSection}
                  </h2>
                  {canModify && !editingApplicant && (
                    <button
                      type="button"
                      onClick={() => setEditingApplicant(true)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-md border border-brand-border px-3 text-sm font-medium text-brand-primary hover:bg-brand-bg sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-xs"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      <span>{d.editApplicantBtn}</span>
                    </button>
                  )}
                </div>

                {editingApplicant ? (
                  <form onSubmit={handleSaveApplicant} className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {d.applicantName}
                        </label>
                        <input
                          type="text"
                          required
                          value={applicantDraft.submitter_name}
                          onChange={(e) =>
                            setApplicantDraft((s) => ({ ...s, submitter_name: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {d.applicantNameNe}
                        </label>
                        <input
                          type="text"
                          value={applicantDraft.submitter_name_ne}
                          onChange={(e) =>
                            setApplicantDraft((s) => ({ ...s, submitter_name_ne: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {d.applicantPhone}
                        </label>
                        <input
                          type="text"
                          value={applicantDraft.submitter_phone}
                          onChange={(e) =>
                            setApplicantDraft((s) => ({ ...s, submitter_phone: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {d.applicantEmail}
                        </label>
                        <input
                          type="email"
                          value={applicantDraft.submitter_email}
                          onChange={(e) =>
                            setApplicantDraft((s) => ({ ...s, submitter_email: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brand-muted">
                        {d.applicantAddress}
                      </label>
                      <input
                        type="text"
                        value={applicantDraft.submitter_address}
                        onChange={(e) =>
                          setApplicantDraft((s) => ({ ...s, submitter_address: e.target.value }))
                        }
                        className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingApplicant}
                        className="inline-flex h-11 items-center gap-1.5 rounded-md bg-brand-primary px-3 text-sm font-medium text-brand-surface disabled:opacity-50 sm:h-8 sm:text-xs"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{d.saveApplicantBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingApplicant(false)}
                        className="inline-flex h-11 items-center gap-1.5 rounded-md border border-brand-border px-3 text-sm font-medium text-brand-muted sm:h-8 sm:text-xs"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{d.cancelBtn}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-brand-muted">{d.applicantName}</dt>
                      <dd className="font-medium text-brand-text">
                        {detail.submitter_name}
                        {detail.submitter_name_ne ? ` (${detail.submitter_name_ne})` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-brand-muted">{d.applicantPhone}</dt>
                      <dd className="font-medium text-brand-text">
                        {detail.submitter_phone ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-brand-muted">{d.applicantEmail}</dt>
                      <dd className="font-mono text-xs text-brand-text">
                        {detail.submitter_email || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-brand-muted">{d.applicantAddress}</dt>
                      <dd className="text-brand-text">{detail.submitter_address ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-brand-muted">{d.submittedDate}</dt>
                      <dd className="text-xs text-brand-muted">
                        {new Date(detail.created_at).toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                )}
              </section>

              {/* Manual Phone Verification */}
              <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-5">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {d.verificationSection}
                </h2>
                <p className="text-xs leading-relaxed text-brand-muted">{d.verificationDesc}</p>

                {detail.submitter_phone ? (
                  <a
                    href={`tel:${detail.submitter_phone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:h-10 sm:text-xs"
                  >
                    <Phone className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                    <span>
                      {d.callApplicantBtn}: {detail.submitter_phone}
                    </span>
                  </a>
                ) : (
                  <p className="rounded-md border border-brand-accent/40 bg-brand-accent/10 px-3 py-2 text-xs text-brand-primary">
                    {d.noPhoneWarning}
                  </p>
                )}

                <div className="space-y-2 border-t border-brand-border pt-3">
                  <label className="block text-xs font-medium text-brand-muted">
                    {d.verificationNoteLabel}
                  </label>
                  <textarea
                    rows={3}
                    readOnly={!canModify}
                    value={verificationNote}
                    onChange={(e) => setVerificationNote(e.target.value)}
                    placeholder={d.verificationNotePlaceholder}
                    className="w-full rounded-md border border-brand-border bg-brand-bg p-2.5 text-xs text-brand-text"
                  />
                  {canModify && (
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={savingNote}
                      className="inline-flex h-11 items-center gap-1.5 rounded-md border border-brand-border bg-brand-bg px-3 text-sm font-medium text-brand-primary hover:border-brand-accent disabled:opacity-50 sm:h-8 sm:text-xs"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{savingNote ? '…' : d.saveNoteBtn}</span>
                    </button>
                  )}
                </div>

                {detail.rejection_reason && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <span className="font-semibold">{d.rejectionReasonLabel}: </span>
                    {detail.rejection_reason}
                  </div>
                )}
              </section>
            </div>

            {/* Existing Approved Ancestors */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {d.existingAncestorsSection}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-sm border border-brand-border bg-brand-bg px-2.5 py-0.5 text-xs text-brand-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
                  <span>{d.protectedRecord}</span>
                </span>
              </div>

              <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-brand-border bg-brand-bg p-3">
                  <p className="text-xs text-brand-muted">{d.branchLabel}</p>
                  <p className="mt-1 font-semibold text-brand-primary">
                    {branchNumber != null
                      ? `${t.tree.branchPrefix} ${formatLocaleNumber(branchNumber, language)}`
                      : '—'}
                  </p>
                </div>
                <div className="rounded-md border border-brand-border bg-brand-bg p-3">
                  <p className="text-xs text-brand-muted">{d.selected21Label}</p>
                  <p className="mt-1 font-semibold text-brand-primary">
                    {detail.selected_gen21_person
                      ? getDisplayName(detail.selected_gen21_person)
                      : '—'}
                  </p>
                </div>
                <div className="rounded-md border border-brand-border bg-brand-bg p-3">
                  <p className="text-xs text-brand-muted">{d.selected22Label}</p>
                  <p className="mt-1 font-semibold text-brand-primary">
                    {detail.selected_gen22_person
                      ? getDisplayName(detail.selected_gen22_person)
                      : '—'}
                  </p>
                </div>
                <div className="rounded-md border border-brand-border bg-brand-bg p-3">
                  <p className="text-xs text-brand-muted">{d.latestAncestorLabel}</p>
                  <p className="mt-1 font-semibold text-brand-primary">
                    {detail.parent_person
                      ? `${getDisplayName(detail.parent_person)} (${t.tree.generationPrefix} ${formatLocaleNumber(detail.parent_person.generation_number, language)})`
                      : '—'}
                  </p>
                </div>
              </div>

              {!detail.parent_person && (
                <p className="text-xs text-brand-muted">{d.noAncestorLinked}</p>
              )}
            </section>

            {/* Complete Family Chain Preview */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-3 sm:p-5">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {d.chainTitle}
                </h2>
                <p className="mt-1 text-xs text-brand-muted">{d.chainDesc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {detail.ancestors.map((anc, idx) => (
                  <React.Fragment key={anc.id}>
                    {idx > 0 && <span className="text-brand-muted">→</span>}
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-primary/30 bg-brand-primary/10 px-2.5 py-1 font-medium text-brand-primary">
                      <span className="rounded-xs bg-brand-primary px-1.5 py-0.5 text-xs text-brand-surface">
                        {d.existingBadge}
                      </span>
                      <span>
                        {getDisplayName(anc)} (
                        {formatLocaleNumber(anc.generation_number, language)})
                      </span>
                    </span>
                  </React.Fragment>
                ))}
                {orderedMembers.map((m, idx) => {
                  const isApplicant = idx === orderedMembers.length - 1;
                  return (
                    <React.Fragment key={m.id}>
                      {(detail.ancestors.length > 0 || idx > 0) && (
                        <span className="text-brand-muted">→</span>
                      )}
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-accent/50 bg-brand-accent/15 px-2.5 py-1 font-medium text-brand-primary">
                        <span className="rounded-xs bg-brand-accent px-1.5 py-0.5 text-xs text-brand-primary">
                          {isApplicant ? d.applicantBadge : d.proposedBadge}
                        </span>
                        <span>
                          {getDisplayName(m)}
                          {m.generation_number != null
                            ? ` (${formatLocaleNumber(m.generation_number, language)})`
                            : ''}
                        </span>
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            </section>

            {/* Pre-approval Validation Summary */}
            <section
              className={cn(
                'rounded-lg border p-4 space-y-2',
                validationIssues.length > 0
                  ? 'border-brand-accent/50 bg-brand-accent/10'
                  : 'border-brand-primary/25 bg-brand-primary/5'
              )}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
                {validationIssues.length > 0 ? (
                  <AlertTriangle className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                )}
                <span>
                  {validationIssues.length > 0 ? d.validationFailed : d.validationPassed}
                </span>
              </div>
              {validationIssues.length > 0 && (
                <ul className="list-inside list-disc space-y-1 text-xs text-brand-text">
                  {validationIssues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              )}
            </section>

            {/* Proposed Family Members */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                    {d.proposedMembersTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted">{d.proposedMembersDesc}</p>
                </div>
                <span className="text-xs font-medium text-brand-muted">
                  {d.memberCount(orderedMembers.length)}
                </span>
              </div>

              <div className="space-y-3">
                {orderedMembers.map((m, idx) => {
                  const isEditing = editingMemberId === m.id && memberDraft !== null;
                  const isApplicant = idx === orderedMembers.length - 1;
                  const photoUrl = photoUrls[m.id];

                  const parentLabel = m.parent_submission_member_id
                    ? orderedMembers.find((x) => x.id === m.parent_submission_member_id)?.full_name
                    : m.parent_person_id && detail.parent_person?.id === m.parent_person_id
                      ? detail.parent_person.full_name
                      : null;

                  return (
                    <div
                      key={m.id}
                      className={cn(
                        'rounded-lg border p-4',
                        isEditing
                          ? 'border-brand-accent bg-brand-surface ring-2 ring-brand-accent/25'
                          : 'border-brand-border bg-brand-bg'
                      )}
                    >
                      {isEditing && memberDraft ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between border-b border-brand-border pb-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                              {d.editMemberBtn}: {m.full_name}
                            </p>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.fullNameEn}
                              </label>
                              <input
                                type="text"
                                required
                                value={memberDraft.full_name}
                                onChange={(e) =>
                                  setMemberDraft((s) => (s ? { ...s, full_name: e.target.value } : s))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.fullNameNe}
                              </label>
                              <input
                                type="text"
                                value={memberDraft.full_name_ne}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, full_name_ne: e.target.value } : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.generationLabel}
                              </label>
                              <input
                                type="number"
                                min={19}
                                value={memberDraft.generation_number}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, generation_number: e.target.value } : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.banshaNumberLabel}
                              </label>
                              <input
                                type="text"
                                value={memberDraft.bansha_number}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, bansha_number: e.target.value } : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 font-mono text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.birthDateLabel}
                              </label>
                              <input
                                type="text"
                                value={memberDraft.birth_date}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, birth_date: e.target.value } : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.genderLabel}
                              </label>
                              <input
                                type="text"
                                value={memberDraft.gender}
                                onChange={(e) =>
                                  setMemberDraft((s) => (s ? { ...s, gender: e.target.value } : s))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.livingStatusLabel}
                              </label>
                              <select
                                value={memberDraft.is_living}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s
                                      ? {
                                        ...s,
                                        is_living: e.target.value as 'true' | 'false' | 'unknown',
                                      }
                                      : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              >
                                <option value="true">{t.contribute.livingOptions.living}</option>
                                <option value="false">{t.contribute.livingOptions.deceased}</option>
                                <option value="unknown">{t.contribute.livingOptions.unknown}</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.parentLabel}
                              </label>
                              <select
                                value={memberDraft.parent_ref}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, parent_ref: e.target.value } : s
                                  )
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              >
                                <option value="">{d.parentNone}</option>
                                {detail.parent_person && (
                                  <option value={`person:${detail.parent_person.id}`}>
                                    {detail.parent_person.full_name} (Gen{' '}
                                    {detail.parent_person.generation_number} · {d.existingBadge})
                                  </option>
                                )}
                                {orderedMembers
                                  .filter((other) => other.id !== m.id)
                                  .map((other) => (
                                    <option key={other.id} value={`member:${other.id}`}>
                                      {other.full_name} (Gen {other.generation_number ?? '?'} ·{' '}
                                      {d.proposedBadge})
                                    </option>
                                  ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.photoLabel}
                              </label>
                              <label className="mt-1 inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-9 sm:text-xs">
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{uploadingPhoto ? d.photoUploading : d.uploadPhotoBtn}</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="sr-only"
                                  onChange={(e) => handlePhotoUpload(m.id, e.target.files?.[0])}
                                />
                              </label>
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.biographyLabel}
                              </label>
                              <textarea
                                rows={2}
                                value={memberDraft.biography_summary}
                                onChange={(e) =>
                                  setMemberDraft((s) =>
                                    s ? { ...s, biography_summary: e.target.value } : s
                                  )
                                }
                                className="mt-1 w-full rounded-md border border-brand-border bg-brand-surface p-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                {d.notesLabel}
                              </label>
                              <textarea
                                rows={2}
                                value={memberDraft.notes}
                                onChange={(e) =>
                                  setMemberDraft((s) => (s ? { ...s, notes: e.target.value } : s))
                                }
                                className="mt-1 w-full rounded-md border border-brand-border bg-brand-surface p-2 text-sm"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveMember(m.id)}
                              disabled={savingMember || memberDraft.full_name.trim().length < 2}
                              className="inline-flex h-11 items-center gap-1.5 rounded-md bg-brand-primary px-3 text-sm font-medium text-brand-surface disabled:opacity-50 sm:h-8 sm:text-xs"
                            >
                              <Save className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{d.saveMemberBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMemberId(null);
                                setMemberDraft(null);
                              }}
                              className="inline-flex h-11 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-muted sm:h-8 sm:text-xs"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{d.cancelBtn}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            {photoUrl && (
                              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md border border-brand-border bg-brand-surface">
                                <img
                                  src={photoUrl}
                                  alt={m.full_name}
                                  className="h-full w-full object-cover object-top"
                                />
                              </div>
                            )}
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-brand-primary">
                                  {m.full_name}
                                  {m.full_name_ne ? ` (${m.full_name_ne})` : ''}
                                </p>
                                {isApplicant && (
                                  <span className="rounded-xs bg-brand-accent/20 px-1.5 py-0.5 text-xs font-semibold text-brand-primary">
                                    {d.applicantBadge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-brand-muted">
                                {m.generation_number != null
                                  ? `${t.tree.generationPrefix} ${formatLocaleNumber(m.generation_number, language)}`
                                  : 'Generation unset'}
                                {m.bansha_number ? ` · ${m.bansha_number}` : ''}
                                {m.birth_date ? ` · ${m.birth_date}` : ''}
                                {m.gender ? ` · ${m.gender}` : ''}
                              </p>
                              {parentLabel && (
                                <p className="text-xs text-brand-muted">
                                  {d.parentLabel}: <span className="text-brand-text">{parentLabel}</span>
                                </p>
                              )}
                              {m.biography_summary && (
                                <p className="text-xs text-brand-text">{m.biography_summary}</p>
                              )}
                              {m.notes && (
                                <p className="text-xs italic text-brand-muted">{m.notes}</p>
                              )}
                            </div>
                          </div>

                          {canModify && (
                            <button
                              type="button"
                              onClick={() => startEditMember(m)}
                              className="inline-flex min-h-11 items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-xs"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>{d.editMemberBtn}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Action Bar */}
            {canModify && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5">
                {detail.status === 'submitted' && (
                  <button
                    type="button"
                    onClick={handleMarkUnderReview}
                    disabled={submittingAction}
                    className="h-11 rounded-md border border-brand-border bg-brand-bg px-4 text-sm font-medium text-brand-primary hover:border-brand-accent disabled:opacity-50 sm:h-9 sm:text-xs"
                  >
                    {d.markUnderReviewBtn}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setModalMode('reject');
                    setModalText('');
                  }}
                  disabled={submittingAction}
                  className="h-11 rounded-md border border-red-200 bg-red-50 px-4 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 sm:h-9 sm:text-xs"
                >
                  {d.rejectBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalMode('approve');
                    setModalText(verificationNote);
                  }}
                  disabled={submittingAction || validationIssues.length > 0}
                  className="h-11 w-full rounded-md bg-brand-primary px-5 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 disabled:opacity-50 sm:ml-auto sm:h-9 sm:w-auto sm:text-xs"
                >
                  {d.approveBtn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Approve / Reject Confirmation Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-primary/35 p-4">
          <form
            onSubmit={handleModalSubmit}
            className="w-full max-w-md space-y-4 rounded-lg border border-brand-border bg-brand-surface p-4 shadow-md sm:p-6"
          >
            <h3 className="text-lg font-semibold text-brand-primary">
              {modalMode === 'approve' ? d.approveModal.title : d.rejectModal.title}
            </h3>

            <p className="text-xs leading-relaxed text-brand-muted">
              {modalMode === 'approve' ? d.approveModal.warningText : d.rejectModal.warningText}
            </p>

            {modalMode === 'approve' && (
              <div className="rounded-md border border-brand-border bg-brand-bg p-3 text-xs space-y-1.5">
                <p className="font-semibold text-brand-primary">{d.approvalChecklistTitle}</p>
                <ul className="list-inside list-disc space-y-1 text-brand-muted">
                  {d.approvalChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <textarea
              rows={3}
              required={modalMode === 'reject'}
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              placeholder={
                modalMode === 'approve' ? d.approveModal.notesPlaceholder : d.rejectModal.placeholder
              }
              className="w-full rounded-md border border-brand-border bg-brand-bg p-3 text-sm text-brand-text"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="h-11 rounded-md border border-brand-border px-4 text-sm font-medium text-brand-muted sm:h-9 sm:text-xs"
              >
                {d.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submittingAction || (modalMode === 'reject' && !modalText.trim())}
                className={cn(
                  'h-11 rounded-md px-4 text-sm font-semibold text-brand-surface disabled:opacity-50 sm:h-9 sm:text-xs',
                  modalMode === 'reject' ? 'bg-red-700' : 'bg-brand-primary'
                )}
              >
                {submittingAction
                  ? '…'
                  : modalMode === 'approve'
                    ? d.approveModal.confirmBtn
                    : d.rejectModal.submitBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
