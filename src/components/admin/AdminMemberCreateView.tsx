import * as React from 'react';
import {
  CheckCircle2,
  ChevronDown,
  GitFork,
  Plus,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { EditableAdminTree } from '@/components/admin/EditableAdminTree';
import { SiblingOrderPanel } from '@/components/admin/SiblingOrderPanel';
import { buildChildrenMap } from '@/lib/genealogy/person-helpers';
import { listApprovedPersons } from '@/services/persons.service';
import {
  archivePersonAdmin,
  createPersonAdmin,
  updatePersonAdmin,
  uploadApprovedMemberPhoto,
} from '@/services/admin.service';
import { getPublicPhotoUrl } from '@/services/storage.service';
import type { PublicPerson } from '@/types/genealogy';
import type { BirthDatePrecision } from '@/types/database';
import { cn } from '@/lib/utils/cn';

interface AdminMemberCreateViewProps {
  currentPath: string;
}

export function AdminMemberCreateView({ currentPath }: AdminMemberCreateViewProps) {
  const { language, t } = useLanguage();
  const c = t.admin.members.create;
  const formRef = React.useRef<HTMLDivElement | null>(null);

  const [approvedPersons, setApprovedPersons] = React.useState<PublicPerson[]>([]);
  const [loadingTree, setLoadingTree] = React.useState(true);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());

  // Mode: 'add' or 'edit'
  const [editingPerson, setEditingPerson] = React.useState<PublicPerson | null>(null);
  const [selectedParentId, setSelectedParentId] = React.useState('');
  const [rootGeneration, setRootGeneration] = React.useState(1);

  // Essential fields
  const [fullName, setFullName] = React.useState('');
  const [fullNameNe, setFullNameNe] = React.useState('');
  const [branchIndex, setBranchIndex] = React.useState('');
  const [banshaNumber, setBanshaNumber] = React.useState('');
  const [gender, setGender] = React.useState('');
  const [isLiving, setIsLiving] = React.useState<'true' | 'false' | 'unknown'>('unknown');

  // Optional details
  const [birthDate, setBirthDate] = React.useState('');
  const [birthPrecision, setBirthPrecision] = React.useState<BirthDatePrecision>('unknown');
  const [deathDate, setDeathDate] = React.useState('');
  const [photoPath, setPhotoPath] = React.useState('');
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [biography, setBiography] = React.useState('');
  const [notes, setNotes] = React.useState('');

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [createdPerson, setCreatedPerson] = React.useState<PublicPerson | null>(null);

  const loadApproved = React.useCallback(async () => {
    setLoadingTree(true);
    try {
      const list = await listApprovedPersons();
      setApprovedPersons(list);
      setExpandedIds((prev) => {
        if (prev.size > 0) return prev;
        const initial = new Set<string>();
        for (const p of list) {
          if (!p.parent_id || p.generation_number <= 2) {
            initial.add(p.id);
          }
        }
        return initial;
      });
    } catch {
      setApprovedPersons([]);
    } finally {
      setLoadingTree(false);
    }
  }, []);

  React.useEffect(() => {
    loadApproved();
  }, [loadApproved]);

  const selectedParent = React.useMemo(
    () => approvedPersons.find((p) => p.id === selectedParentId) ?? null,
    [approvedPersons, selectedParentId]
  );

  const childrenMap = React.useMemo(
    () => buildChildrenMap(approvedPersons),
    [approvedPersons]
  );

  const siblingPanelParent = React.useMemo(() => {
    if (editingPerson?.parent_id) {
      return approvedPersons.find((p) => p.id === editingPerson.parent_id) ?? null;
    }
    if (selectedParent) return selectedParent;
    return approvedPersons.find((p) => (childrenMap.get(p.id)?.length ?? 0) >= 2) ?? null;
  }, [editingPerson, selectedParent, approvedPersons, childrenMap]);

  const siblingPanelChildren = React.useMemo(
    () => (siblingPanelParent ? childrenMap.get(siblingPanelParent.id) ?? [] : []),
    [siblingPanelParent, childrenMap]
  );

  const nextAutoSiblingOrder = React.useMemo(() => {
    if (!selectedParent) return null;
    const kids = childrenMap.get(selectedParent.id) ?? [];
    const maxOrder = kids.reduce((max, k) => Math.max(max, k.sibling_order ?? 0), 0);
    return maxOrder + 1;
  }, [selectedParent, childrenMap]);

  const hasApprovedMembers = approvedPersons.length > 0;
  const computedGeneration = editingPerson
    ? editingPerson.generation_number
    : selectedParent
    ? selectedParent.generation_number + 1
    : rootGeneration;
  const derivedBranch = editingPerson
    ? editingPerson.branch_index ?? (branchIndex ? Number(branchIndex) : null)
    : selectedParent?.branch_index ?? (branchIndex ? Number(branchIndex) : null);

  const scrollToFormOnSmallScreens = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetFormFields = React.useCallback(() => {
    setFullName('');
    setFullNameNe('');
    setBranchIndex('');
    setBanshaNumber('');
    setBirthDate('');
    setBirthPrecision('unknown');
    setDeathDate('');
    setGender('');
    setIsLiving('unknown');
    setPhotoPath('');
    setBiography('');
    setNotes('');
  }, []);

  const handleSelectAddChild = (parent: PublicPerson) => {
    setEditingPerson(null);
    setCreatedPerson(null);
    setError(null);
    setFeedback(null);
    setSelectedParentId(parent.id);
    setExpandedIds((prev) => new Set(prev).add(parent.id));
    resetFormFields();
    scrollToFormOnSmallScreens();
  };

  const handleSelectEdit = (person: PublicPerson) => {
    setEditingPerson(person);
    setCreatedPerson(null);
    setError(null);
    setFeedback(null);
    setFullName(person.full_name);
    setFullNameNe(person.full_name_ne ?? '');
    setBranchIndex(person.branch_index != null ? String(person.branch_index) : '');
    setBanshaNumber(person.bansha_number ?? '');
    setBirthDate(person.birth_date ?? '');
    setBirthPrecision(person.birth_date_precision ?? 'unknown');
    setDeathDate(person.death_date ?? '');
    setGender(person.gender ?? '');
    setIsLiving(person.is_living === true ? 'true' : person.is_living === false ? 'false' : 'unknown');
    setPhotoPath(person.photo_path ?? '');
    setBiography(person.biography_summary ?? '');
    setNotes('');
    scrollToFormOnSmallScreens();
  };

  const handleSwitchToAdd = (parentId = '') => {
    setEditingPerson(null);
    setCreatedPerson(null);
    setError(null);
    setFeedback(null);
    if (parentId) setSelectedParentId(parentId);
    resetFormFields();
  };

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePhotoChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    const { path, error: err } = await uploadApprovedMemberPhoto(file);
    setUploadingPhoto(false);
    if (err || !path) {
      setError(err ?? 'Failed to upload photograph.');
      return;
    }
    setPhotoPath(path);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (fullName.trim().length < 2) {
      setError(c.nameRequiredError);
      return;
    }

    if (editingPerson) {
      setSubmitting(true);
      const { data, error: err } = await updatePersonAdmin(
        editingPerson.id,
        {
          full_name: fullName.trim(),
          full_name_ne: fullNameNe.trim() || null,
          branch_index: branchIndex ? Number(branchIndex) : editingPerson.branch_index,
          bansha_number: banshaNumber.trim() || null,
          birth_date: birthDate.trim() || null,
          birth_date_precision: birthPrecision,
          death_date: deathDate.trim() || null,
          gender: gender.trim() || null,
          is_living: isLiving === 'true' ? true : isLiving === 'false' ? false : null,
          photo_path: photoPath.trim() || null,
          biography_summary: biography.trim() || null,
        },
        notes.trim() ? { notes: notes.trim() } : undefined
      );
      setSubmitting(false);
      if (err || !data) {
        setError(err ?? 'Failed to update member.');
        return;
      }
      setEditingPerson(data);
      setFeedback(t.admin.members.detail.savedSuccess);
      await loadApproved();
      return;
    }

    if (hasApprovedMembers && !selectedParent) {
      setError(c.parentRequiredError);
      return;
    }

    setSubmitting(true);
    const { data, error: err } = await createPersonAdmin(
      {
        full_name: fullName.trim(),
        full_name_ne: fullNameNe.trim() || null,
        parent_id: selectedParent ? selectedParent.id : null,
        generation_number: computedGeneration,
        branch_index: derivedBranch,
        bansha_number: banshaNumber.trim() || null,
        birth_date: birthDate.trim() || null,
        birth_date_precision: birthPrecision,
        death_date: deathDate.trim() || null,
        gender: gender.trim() || null,
        is_living: isLiving === 'true' ? true : isLiving === 'false' ? false : null,
        photo_path: photoPath.trim() || null,
        biography_summary: biography.trim() || null,
      },
      {
        notes: notes.trim() || null,
      }
    );
    setSubmitting(false);

    if (err || !data) {
      setError(err ?? 'Failed to add member.');
      return;
    }

    if (selectedParent) {
      setExpandedIds((prev) => new Set(prev).add(selectedParent.id).add(data.id));
    } else {
      setExpandedIds((prev) => new Set(prev).add(data.id));
    }
    setCreatedPerson(data);
    await loadApproved();
  };

  const handleArchiveEditing = async () => {
    if (!editingPerson) return;
    if (!confirm(`${t.admin.members.archiveModal.title}: ${editingPerson.full_name}?`)) return;
    setSubmitting(true);
    setError(null);
    const { error: err } = await archivePersonAdmin(editingPerson.id);
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    handleSwitchToAdd();
    await loadApproved();
  };

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <a
              href={ADMIN_ROUTES.members}
              className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary hover:text-brand-accent"
            >
              {t.admin.members.detail.backToList}
            </a>
            <h1 className="mt-1 text-xl font-bold text-brand-primary sm:text-2xl">{c.title}</h1>
            <p className="mt-0.5 text-sm text-brand-muted">{c.subtitle}</p>
          </div>

          {editingPerson && (
            <button
              type="button"
              onClick={() => handleSwitchToAdd()}
              className="inline-flex h-11 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-9 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.switchToAddBtn}</span>
            </button>
          )}
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Left: Clickable Editable Family Tree + Sibling Order Manager */}
          <div className="space-y-5 lg:col-span-6">
            <EditableAdminTree
              persons={approvedPersons}
              loading={loadingTree}
              activeParentId={selectedParentId}
              editingPersonId={editingPerson?.id ?? null}
              expandedIds={expandedIds}
              onToggleExpand={handleToggleExpand}
              onExpandAll={() => setExpandedIds(new Set(approvedPersons.map((p) => p.id)))}
              onCollapseAll={() => setExpandedIds(new Set())}
              onSelectAddChild={handleSelectAddChild}
              onSelectEdit={handleSelectEdit}
            />

            {siblingPanelParent && siblingPanelChildren.length >= 2 && (
              <SiblingOrderPanel
                parent={siblingPanelParent}
                siblings={siblingPanelChildren}
                onOrderSaved={loadApproved}
              />
            )}
          </div>

          {/* Right: Streamlined Add / Edit Form */}
          <div ref={formRef} className="lg:sticky lg:top-20 lg:col-span-6">
            {createdPerson ? (
              <div className="space-y-5 rounded-lg border border-brand-primary/25 bg-brand-surface p-4 text-center sm:p-7">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-brand-accent/40 bg-brand-accent/10 text-brand-accent">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-brand-primary">{c.successTitle}</h2>
                  <p className="mt-1 text-sm text-brand-muted">
                    {createdPerson.full_name} ·{' '}
                    {formatGenerationHeader(createdPerson.generation_number, language)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={PUBLIC_ROUTES.familyMember(createdPerson.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-border bg-brand-bg px-4 text-sm font-semibold text-brand-primary hover:border-brand-accent sm:text-xs"
                  >
                    <User className="h-4 w-4" aria-hidden="true" />
                    <span>{c.viewProfileBtn}</span>
                  </a>
                  <a
                    href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(createdPerson.id)}`}
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:text-xs"
                  >
                    <GitFork className="h-4 w-4" aria-hidden="true" />
                    <span>{c.viewTreeBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleSwitchToAdd(selectedParentId)}
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-accent bg-brand-accent/15 px-4 text-sm font-semibold text-brand-primary hover:bg-brand-accent/25 sm:text-xs"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{c.addAnotherBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-4 rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5"
              >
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

                {/* Context Banner: Editing OR Adding under Parent */}
                {editingPerson ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-accent/60 bg-brand-accent/10 p-3.5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                        {c.editingModeTitle}
                      </p>
                      <p className="text-base font-semibold text-brand-primary">
                        {editingPerson.full_name} ·{' '}
                        {formatGenerationHeader(editingPerson.generation_number, language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectAddChild(editingPerson)}
                      className="inline-flex h-11 items-center gap-1 rounded-md bg-brand-primary px-3 text-sm font-medium text-brand-surface sm:h-9 sm:text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{c.addChildUnderBtn}</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-md border border-brand-border bg-brand-bg p-3.5 space-y-3">
                    {hasApprovedMembers ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                              {c.parentLabel} <span className="text-brand-accent">*</span>
                            </p>
                            <p className="text-sm font-semibold text-brand-primary">
                              {selectedParent
                                ? `${selectedParent.full_name} (${formatGenerationHeader(selectedParent.generation_number, language)})`
                                : c.selectParentOption}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-sm border border-brand-border bg-brand-surface px-2 py-0.5 text-xs font-medium text-brand-primary">
                              → {formatGenerationHeader(computedGeneration, language)}
                            </span>
                            {nextAutoSiblingOrder != null && (
                              <span className="rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 text-xs font-medium text-brand-primary">
                                {formatSiblingPosition(
                                  nextAutoSiblingOrder,
                                  nextAutoSiblingOrder,
                                  language
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                        <select
                          required
                          value={selectedParentId}
                          onChange={(e) => setSelectedParentId(e.target.value)}
                          disabled={loadingTree}
                          aria-label={c.parentLabel}
                          className="h-11 w-full rounded-md border border-brand-border bg-brand-surface px-2.5 text-base sm:h-9 sm:text-xs"
                        >
                          <option value="">{c.selectParentOption}</option>
                          {approvedPersons.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.full_name} — {formatGenerationHeader(p.generation_number, language)}
                              {p.bansha_number ? ` · ${p.bansha_number}` : ''}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-brand-muted">{c.firstRootNote}</p>
                        <select
                          value={rootGeneration}
                          onChange={(e) => setRootGeneration(Number(e.target.value))}
                          className="h-11 w-full rounded-md border border-brand-border bg-brand-surface px-2.5 text-base sm:h-9 sm:text-xs"
                        >
                          {Array.from({ length: 22 }, (_, i) => i + 1).map((g) => (
                            <option key={g} value={g}>
                              {formatGenerationHeader(g, language)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedParent && !selectedParent.branch_index && selectedParent.generation_number === 19 && (
                      <select
                        value={branchIndex}
                        onChange={(e) => setBranchIndex(e.target.value)}
                        className="h-11 w-full rounded-md border border-brand-border bg-brand-surface px-2.5 text-base sm:h-9 sm:text-xs"
                      >
                        <option value="">{c.selectBranchOption}</option>
                        {[1, 2, 3, 4, 5, 6].map((b) => (
                          <option key={b} value={b}>
                            {t.tree.branchPrefix} {formatLocaleNumber(b, language)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Core Fields */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.member.fullNameEn} <span className="text-brand-accent">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.member.fullNameNe}
                    </label>
                    <input
                      type="text"
                      value={fullNameNe}
                      onChange={(e) => setFullNameNe(e.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.member.banshaNumber}
                    </label>
                    <input
                      type="text"
                      value={banshaNumber}
                      onChange={(e) => setBanshaNumber(e.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.contribute.livingStatusLabel}
                    </label>
                    <select
                      value={isLiving}
                      onChange={(e) => setIsLiving(e.target.value as 'true' | 'false' | 'unknown')}
                      className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                    >
                      <option value="true">{t.contribute.livingOptions.living}</option>
                      <option value="false">{t.contribute.livingOptions.deceased}</option>
                      <option value="unknown">{t.contribute.livingOptions.unknown}</option>
                    </select>
                  </div>
                </div>

                {/* Collapsible Optional Details */}
                <details className="rounded-md border border-brand-border bg-brand-bg/50 p-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-brand-primary">
                    <span>{t.member.additionalSection}</span>
                    <ChevronDown className="h-4 w-4 text-brand-muted" aria-hidden="true" />
                  </summary>

                  <div className="mt-3 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {t.member.gender}
                        </label>
                        <input
                          type="text"
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {t.member.dateOfBirth}
                        </label>
                        <input
                          type="text"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {t.contribute.birthPrecisionLabel}
                        </label>
                        <select
                          value={birthPrecision}
                          onChange={(e) => setBirthPrecision(e.target.value as BirthDatePrecision)}
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                        >
                          <option value="exact">{t.contribute.precisionOptions.exact}</option>
                          <option value="year">{t.contribute.precisionOptions.year}</option>
                          <option value="approximate">{t.contribute.precisionOptions.approximate}</option>
                          <option value="unknown">{t.contribute.precisionOptions.unknown}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brand-muted">
                          {t.member.dateOfDeath}
                        </label>
                        <input
                          type="text"
                          value={deathDate}
                          onChange={(e) => setDeathDate(e.target.value)}
                          className="mt-1 h-9 w-full rounded-md border border-brand-border bg-brand-surface px-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-brand-muted">
                        {t.admin.submissions.detail.photoLabel}
                      </label>
                      <div className="mt-1 flex flex-wrap items-center gap-3">
                        {photoPath && (
                          <div className="h-14 w-11 overflow-hidden rounded border border-brand-border bg-brand-surface">
                            <img
                              src={getPublicPhotoUrl(photoPath)}
                              alt={fullName || 'Preview'}
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                        )}
                        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-9 sm:text-xs">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {uploadingPhoto
                              ? t.admin.submissions.detail.photoUploading
                              : t.admin.submissions.detail.uploadPhotoBtn}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(e) => handlePhotoChange(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-brand-muted">
                        {t.member.biography}
                      </label>
                      <textarea
                        rows={2}
                        value={biography}
                        onChange={(e) => setBiography(e.target.value)}
                        className="mt-1 w-full rounded-md border border-brand-border bg-brand-surface p-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-brand-muted">
                        {t.admin.submissions.detail.notesLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1 w-full rounded-md border border-brand-border bg-brand-surface p-2 text-sm"
                      />
                    </div>
                  </div>
                </details>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {editingPerson ? (
                    <button
                      type="button"
                      onClick={handleArchiveEditing}
                      disabled={submitting}
                      className="h-11 rounded-md border border-red-200 bg-red-50 px-4 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 sm:h-10 sm:text-xs"
                    >
                      {t.admin.members.archiveBtn}
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={submitting || fullName.trim().length < 2}
                    className={cn(
                      'h-11 rounded-md bg-brand-primary px-6 text-sm font-semibold text-brand-surface disabled:opacity-50 sm:h-10 sm:text-xs'
                    )}
                  >
                    {submitting
                      ? '…'
                      : editingPerson
                      ? t.admin.members.detail.saveBtn
                      : c.submitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
