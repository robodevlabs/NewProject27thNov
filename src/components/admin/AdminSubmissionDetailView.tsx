import * as React from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Save, X } from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import {
  approveSubmission,
  getSubmissionById,
  transitionSubmissionStatus,
  updateSubmissionMemberAdmin,
  type SubmissionDetail,
} from '@/services/admin.service';
import type { SubmissionMember } from '@/types/genealogy';
import { DetailPageSkeleton } from '@/components/admin/AdminSkeletons';
import { cn } from '@/lib/utils/cn';

interface AdminSubmissionDetailViewProps {
  currentPath: string;
}

export function AdminSubmissionDetailView({ currentPath }: AdminSubmissionDetailViewProps) {
  const { language, t } = useLanguage();
  const [submissionId, setSubmissionId] = React.useState('');
  const [detail, setDetail] = React.useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  // Inline member editing
  const [editingMemberId, setEditingMemberId] = React.useState<string | null>(null);
  const [memberDraft, setMemberDraft] = React.useState<Partial<SubmissionMember>>({});
  const [savingMember, setSavingMember] = React.useState(false);

  // Action modals
  const [modalMode, setModalMode] = React.useState<'approve' | 'correction' | 'reject' | null>(null);
  const [modalText, setModalText] = React.useState('');
  const [submittingAction, setSubmittingAction] = React.useState(false);

  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id') ?? '';
    setSubmissionId(id);
  }, []);

  const loadDetail = React.useCallback(async (id: string) => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await getSubmissionById(id);
    if (!res) {
      setError(t.admin.errorLoadingData);
    }
    setDetail(res);
    setLoading(false);
  }, [t.admin.errorLoadingData]);

  React.useEffect(() => {
    if (submissionId) {
      loadDetail(submissionId);
    }
  }, [submissionId, loadDetail]);

  const validationWarnings = React.useMemo(() => {
    if (!detail) return [];
    const warnings: string[] = [];
    const members = detail.members;
    if (members.length === 0) {
      warnings.push('No proposed members attached to this submission.');
      return warnings;
    }
    const missingGen = members.some((m) => m.generation_number == null);
    if (missingGen) {
      warnings.push('One or more proposed members are missing a generation number.');
    }
    const sorted = [...members]
      .filter((m) => m.generation_number != null)
      .sort((a, b) => (a.generation_number ?? 0) - (b.generation_number ?? 0));
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]?.generation_number ?? 0;
      const curr = sorted[i]?.generation_number ?? 0;
      if (curr - prev > 1) {
        warnings.push(`Gap detected between Generation ${prev} and Generation ${curr}.`);
      }
    }
    if (detail.parent_person && sorted[0]?.generation_number != null) {
      const expected = detail.parent_person.generation_number + 1;
      if (sorted[0].generation_number !== expected) {
        warnings.push(
          `First proposed member is Gen ${sorted[0].generation_number}, expected Gen ${expected} (child of ${detail.parent_person.full_name}).`
        );
      }
    }
    return warnings;
  }, [detail]);

  const startEditMember = (m: SubmissionMember) => {
    setEditingMemberId(m.id);
    setMemberDraft({
      full_name: m.full_name,
      full_name_ne: m.full_name_ne ?? '',
      bansha_number: m.bansha_number ?? '',
      birth_date: m.birth_date ?? '',
      gender: m.gender ?? '',
      biography_summary: m.biography_summary ?? '',
      notes: m.notes ?? '',
    });
  };

  const handleSaveMember = async (memberId: string) => {
    setSavingMember(true);
    setError(null);
    const { error: err } = await updateSubmissionMemberAdmin(submissionId, memberId, {
      full_name: memberDraft.full_name?.trim() || undefined,
      full_name_ne: memberDraft.full_name_ne?.trim() || null,
      bansha_number: memberDraft.bansha_number?.trim() || null,
      birth_date: memberDraft.birth_date?.trim() || null,
      gender: memberDraft.gender?.trim() || null,
      biography_summary: memberDraft.biography_summary?.trim() || null,
      notes: memberDraft.notes?.trim() || null,
    });
    setSavingMember(false);
    if (err) {
      setError(err);
      return;
    }
    setEditingMemberId(null);
    await loadDetail(submissionId);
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
    setFeedback(t.admin.submissions.detail.underReviewSuccess);
    await loadDetail(detail.id);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !modalMode) return;
    setSubmittingAction(true);
    setError(null);
    setFeedback(null);

    if (modalMode === 'approve') {
      const { error: err } = await approveSubmission(detail.id, modalText.trim() || undefined);
      setSubmittingAction(false);
      if (err) {
        setError(err);
        return;
      }
      setFeedback(t.admin.submissions.detail.approvedSuccess);
    } else if (modalMode === 'correction') {
      if (!modalText.trim()) {
        setSubmittingAction(false);
        return;
      }
      const { error: err } = await transitionSubmissionStatus(
        detail.id,
        'correction_requested',
        modalText.trim()
      );
      setSubmittingAction(false);
      if (err) {
        setError(err);
        return;
      }
      setFeedback(t.admin.submissions.detail.correctionSuccess);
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
      setFeedback(t.admin.submissions.detail.rejectedSuccess);
    }

    setModalMode(null);
    setModalText('');
    await loadDetail(detail.id);
  };

  const canModify =
    detail && detail.status !== 'approved' && detail.status !== 'rejected';

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href={ADMIN_ROUTES.submissions}
              className="text-xs font-medium text-brand-primary hover:text-brand-accent"
            >
              {t.admin.submissions.detail.backToList}
            </a>
            <h1 className="mt-1 text-2xl font-bold text-brand-primary">
              {t.admin.submissions.detail.title}
            </h1>
          </div>

          {detail && (
            <span className="inline-flex rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-3 py-1 text-xs font-semibold text-brand-primary">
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
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <DetailPageSkeleton />
        ) : !detail ? (
          <div className="rounded-lg border border-brand-border bg-brand-surface p-8 text-center text-sm text-brand-muted">
            {t.admin.emptyState}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Applicant & Ancestor */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {t.admin.submissions.detail.applicantSection}
                </h2>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-brand-muted">Name</dt>
                    <dd className="font-medium text-brand-text">{detail.submitter_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-brand-muted">Email</dt>
                    <dd className="font-mono text-xs text-brand-text">{detail.submitter_email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-brand-muted">Phone</dt>
                    <dd className="text-brand-text">{detail.submitter_phone ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-brand-muted">Address</dt>
                    <dd className="text-brand-text">{detail.submitter_address ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-brand-muted">Submitted</dt>
                    <dd className="text-xs text-brand-muted">
                      {new Date(detail.created_at).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {t.admin.submissions.detail.existingAncestorSection}
                </h2>
                {detail.parent_person ? (
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-brand-primary">
                      {detail.parent_person.full_name}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {t.tree.generationPrefix}{' '}
                      {formatLocaleNumber(detail.parent_person.generation_number, language)}
                      {detail.parent_person.bansha_number
                        ? ` · ${detail.parent_person.bansha_number}`
                        : ''}
                    </p>
                    <a
                      href={ADMIN_ROUTES.memberDetail(detail.parent_person.id)}
                      className="inline-block pt-1 text-xs font-medium text-brand-primary hover:text-brand-accent"
                    >
                      View Ancestor Record →
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-brand-muted">No target parent person linked.</p>
                )}

                {detail.reviewer_notes && (
                  <div className="border-t border-brand-border pt-2 text-xs">
                    <span className="font-medium text-brand-muted">
                      {t.admin.submissions.detail.reviewerNotesLabel}:{' '}
                    </span>
                    <span className="text-brand-text">{detail.reviewer_notes}</span>
                  </div>
                )}
                {detail.correction_message && (
                  <div className="border-t border-brand-border pt-2 text-xs">
                    <span className="font-medium text-brand-muted">
                      {t.admin.submissions.detail.correctionMessageLabel}:{' '}
                    </span>
                    <span className="text-brand-text">{detail.correction_message}</span>
                  </div>
                )}
                {detail.rejection_reason && (
                  <div className="border-t border-brand-border pt-2 text-xs">
                    <span className="font-medium text-red-700">
                      {t.admin.submissions.detail.rejectionReasonLabel}:{' '}
                    </span>
                    <span className="text-red-700">{detail.rejection_reason}</span>
                  </div>
                )}
              </section>
            </div>

            {/* Lineage Preview */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                {t.admin.submissions.detail.lineagePreview}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {detail.parent_person && (
                  <span className="rounded-md border border-brand-primary/30 bg-brand-primary/10 px-2.5 py-1 font-medium text-brand-primary">
                    {detail.parent_person.full_name} (Gen {detail.parent_person.generation_number})
                  </span>
                )}
                {detail.members.map((m) => (
                  <React.Fragment key={m.id}>
                    <span className="text-brand-muted">→</span>
                    <span className="rounded-md border border-brand-border bg-brand-bg px-2.5 py-1 font-medium text-brand-text">
                      {m.full_name}{' '}
                      {m.generation_number != null ? `(Gen ${m.generation_number})` : ''}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </section>

            {/* Validation warnings */}
            {validationWarnings.length > 0 && (
              <section className="rounded-lg border border-brand-accent/40 bg-brand-accent/10 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
                  <AlertTriangle className="h-4 w-4 text-brand-accent" />
                  <span>{t.admin.submissions.detail.validationWarnings}</span>
                </div>
                <ul className="list-inside list-disc space-y-1 text-xs text-brand-text">
                  {validationWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Proposed Members */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {t.admin.submissions.detail.proposedSection}
                </h2>
                <span className="text-xs text-brand-muted">
                  {t.admin.submissions.detail.memberCount(detail.members.length)}
                </span>
              </div>

              <div className="space-y-3">
                {detail.members.map((m) => {
                  const isEditing = editingMemberId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="rounded-md border border-brand-border bg-brand-bg p-4"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                Full Name (EN)
                              </label>
                              <input
                                type="text"
                                value={memberDraft.full_name ?? ''}
                                onChange={(e) =>
                                  setMemberDraft((d) => ({ ...d, full_name: e.target.value }))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                Full Name (NE)
                              </label>
                              <input
                                type="text"
                                value={memberDraft.full_name_ne ?? ''}
                                onChange={(e) =>
                                  setMemberDraft((d) => ({ ...d, full_name_ne: e.target.value }))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                Bamsa Number
                              </label>
                              <input
                                type="text"
                                value={memberDraft.bansha_number ?? ''}
                                onChange={(e) =>
                                  setMemberDraft((d) => ({ ...d, bansha_number: e.target.value }))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 font-mono text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-brand-muted">
                                Birth Date
                              </label>
                              <input
                                type="text"
                                value={memberDraft.birth_date ?? ''}
                                onChange={(e) =>
                                  setMemberDraft((d) => ({ ...d, birth_date: e.target.value }))
                                }
                                className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-brand-muted">
                              Notes
                            </label>
                            <textarea
                              rows={2}
                              value={memberDraft.notes ?? ''}
                              onChange={(e) =>
                                setMemberDraft((d) => ({ ...d, notes: e.target.value }))
                              }
                              className="mt-1 w-full rounded-md border border-brand-border bg-brand-surface p-2 text-sm"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveMember(m.id)}
                              disabled={savingMember}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand-primary px-3 text-xs font-medium text-brand-surface disabled:opacity-50"
                            >
                              <Save className="h-3.5 w-3.5" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMemberId(null)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-xs font-medium text-brand-muted"
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="font-semibold text-brand-primary">
                              {m.full_name}
                              {m.full_name_ne ? ` (${m.full_name_ne})` : ''}
                            </p>
                            <p className="text-xs text-brand-muted">
                              {m.generation_number != null
                                ? `${t.tree.generationPrefix} ${formatLocaleNumber(m.generation_number, language)}`
                                : 'Generation unset'}
                              {m.birth_date ? ` · ${m.birth_date}` : ''}
                              {m.bansha_number ? ` · ${m.bansha_number}` : ''}
                            </p>
                            {m.notes && <p className="text-xs text-brand-text">{m.notes}</p>}
                          </div>
                          {canModify && (
                            <button
                              type="button"
                              onClick={() => startEditMember(m)}
                              className="inline-flex items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-2.5 py-1 text-xs font-medium text-brand-primary hover:bg-brand-bg"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Action bar */}
            {canModify && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-brand-border bg-brand-surface p-5">
                {detail.status === 'submitted' && (
                  <button
                    type="button"
                    onClick={handleMarkUnderReview}
                    disabled={submittingAction}
                    className="h-9 rounded-md border border-brand-border bg-brand-bg px-4 text-xs font-medium text-brand-primary hover:bg-brand-surface disabled:opacity-50"
                  >
                    {t.admin.submissions.detail.markUnderReviewBtn}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setModalMode('correction');
                    setModalText('');
                  }}
                  disabled={submittingAction}
                  className="h-9 rounded-md border border-brand-accent/50 bg-brand-accent/15 px-4 text-xs font-medium text-brand-primary hover:bg-brand-accent/25 disabled:opacity-50"
                >
                  {t.admin.submissions.detail.requestCorrectionBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalMode('reject');
                    setModalText('');
                  }}
                  disabled={submittingAction}
                  className="h-9 rounded-md border border-red-200 bg-red-50 px-4 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  {t.admin.submissions.detail.rejectBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalMode('approve');
                    setModalText('');
                  }}
                  disabled={submittingAction}
                  className="ml-auto h-9 rounded-md bg-brand-primary px-5 text-xs font-medium text-brand-surface hover:opacity-90 disabled:opacity-50"
                >
                  {t.admin.submissions.detail.approveBtn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation / Reason Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-primary/30 p-4">
          <form
            onSubmit={handleModalSubmit}
            className="w-full max-w-md rounded-lg border border-brand-border bg-brand-surface p-6 shadow-md space-y-4"
          >
            <h3 className="text-lg font-semibold text-brand-primary">
              {modalMode === 'approve' && t.admin.submissions.detail.approveModal.title}
              {modalMode === 'correction' && t.admin.submissions.detail.correctionModal.title}
              {modalMode === 'reject' && t.admin.submissions.detail.rejectModal.title}
            </h3>

            {modalMode === 'approve' && (
              <p className="text-xs text-brand-muted">
                {t.admin.submissions.detail.approveModal.warningText}
              </p>
            )}

            <textarea
              rows={3}
              required={modalMode !== 'approve'}
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              placeholder={
                modalMode === 'approve'
                  ? t.admin.submissions.detail.approveModal.notesPlaceholder
                  : modalMode === 'correction'
                  ? t.admin.submissions.detail.correctionModal.placeholder
                  : t.admin.submissions.detail.rejectModal.placeholder
              }
              className="w-full rounded-md border border-brand-border bg-brand-bg p-3 text-sm text-brand-text"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="h-9 rounded-md border border-brand-border px-4 text-xs font-medium text-brand-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAction || (modalMode !== 'approve' && !modalText.trim())}
                className={cn(
                  'h-9 rounded-md px-4 text-xs font-medium text-brand-surface disabled:opacity-50',
                  modalMode === 'reject' ? 'bg-red-700' : 'bg-brand-primary'
                )}
              >
                {submittingAction
                  ? '…'
                  : modalMode === 'approve'
                  ? t.admin.submissions.detail.approveModal.confirmBtn
                  : modalMode === 'correction'
                  ? t.admin.submissions.detail.correctionModal.submitBtn
                  : t.admin.submissions.detail.rejectModal.submitBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
