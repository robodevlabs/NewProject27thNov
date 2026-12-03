import * as React from 'react';
import { CheckCircle2, GitFork, Plus, Search, Upload, User, UserPlus } from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { formatGenerationHeader, formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { EditableAdminTree } from '@/components/admin/EditableAdminTree';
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

  const [approvedPersons, setApprovedPersons] = React.useState<PublicPerson[]>([]);
  const [loadingTree, setLoadingTree] = React.useState(true);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());

  // Mode: 'add' or 'edit'
  const [editingPerson, setEditingPerson] = React.useState<PublicPerson | null>(null);
  const [parentSearch, setParentSearch] = React.useState('');
  const [selectedParentId, setSelectedParentId] = React.useState('');
  const [rootGeneration, setRootGeneration] = React.useState(1);

  // Form fields (shared between add & edit)
  const [fullName, setFullName] = React.useState('');
  const [fullNameNe, setFullNameNe] = React.useState('');
  const [branchIndex, setBranchIndex] = React.useState('');
  const [banshaNumber, setBanshaNumber] = React.useState('');
  const [birthDate, setBirthDate] = React.useState('');
  const [birthPrecision, setBirthPrecision] = React.useState<BirthDatePrecision>('unknown');
  const [deathDate, setDeathDate] = React.useState('');
  const [gender, setGender] = React.useState('');
  const [isLiving, setIsLiving] = React.useState<'true' | 'false' | 'unknown'>('unknown');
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

  const filteredParents = React.useMemo(() => {
    const q = parentSearch.trim().toLowerCase();
    if (!q) return approvedPersons;
    return approvedPersons.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        (p.full_name_ne?.toLowerCase().includes(q) ?? false) ||
        (p.bansha_number?.toLowerCase().includes(q) ?? false)
    );
  }, [approvedPersons, parentSearch]);

  const selectedParent = React.useMemo(
    () => approvedPersons.find((p) => p.id === selectedParentId) ?? null,
    [approvedPersons, selectedParentId]
  );

  const hasApprovedMembers = approvedPersons.length > 0;
  const computedGeneration = editingPerson
    ? editingPerson.generation_number
    : selectedParent
    ? selectedParent.generation_number + 1
    : rootGeneration;
  const derivedBranch = editingPerson
    ? editingPerson.branch_index ?? (branchIndex ? Number(branchIndex) : null)
    : selectedParent?.branch_index ?? (branchIndex ? Number(branchIndex) : null);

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

  const handleExpandAll = () => {
    setExpandedIds(new Set(approvedPersons.map((p) => p.id)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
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
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href={ADMIN_ROUTES.members}
              className="text-xs font-medium text-brand-primary hover:text-brand-accent"
            >
              {t.admin.members.detail.backToList}
            </a>
            <h1 className="mt-1 text-2xl font-bold text-brand-primary">{c.title}</h1>
            <p className="mt-1 text-sm text-brand-muted">{c.subtitle}</p>
          </div>

          {editingPerson && (
            <button
              type="button"
              onClick={() => handleSwitchToAdd()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-xs font-medium text-brand-primary hover:border-brand-accent"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.switchToAddBtn}</span>
            </button>
          )}
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-12">
          {/* Left: Editable Interactive Family Tree */}
          <div className="xl:col-span-6">
            <EditableAdminTree
              persons={approvedPersons}
              loading={loadingTree}
              activeParentId={selectedParentId}
              editingPersonId={editingPerson?.id ?? null}
              expandedIds={expandedIds}
              onToggleExpand={handleToggleExpand}
              onExpandAll={handleExpandAll}
              onCollapseAll={handleCollapseAll}
              onSelectAddChild={handleSelectAddChild}
              onSelectEdit={handleSelectEdit}
            />
          </div>

          {/* Right: Add or Edit Member Form */}
          <div className="xl:col-span-6">
            {createdPerson ? (
              <div className="rounded-lg border border-brand-primary/25 bg-brand-surface p-8 text-center space-y-5">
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
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={PUBLIC_ROUTES.familyMember(createdPerson.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-border bg-brand-bg px-4 text-xs font-semibold text-brand-primary hover:border-brand-accent"
                  >
                    <User className="h-4 w-4" aria-hidden="true" />
                    <span>{c.viewProfileBtn}</span>
                  </a>
                  <a
                    href={`${PUBLIC_ROUTES.familyTree}?focus=${encodeURIComponent(createdPerson.id)}`}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-4 text-xs font-semibold text-brand-surface hover:bg-brand-primary/90"
                  >
                    <GitFork className="h-4 w-4" aria-hidden="true" />
                    <span>{c.viewTreeBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleSwitchToAdd(selectedParentId)}
                    className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-accent bg-brand-accent/15 px-4 text-xs font-semibold text-brand-primary hover:bg-brand-accent/25"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{c.addAnotherBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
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

                {/* Parent & Lineage Placement (Add mode) OR Editing Header */}
                {editingPerson ? (
                  <section className="rounded-lg border border-brand-accent/60 bg-brand-surface p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                          {c.editingModeTitle}
                        </p>
                        <h2 className="text-lg font-semibold text-brand-primary">
                          {editingPerson.full_name} ·{' '}
                          {formatGenerationHeader(editingPerson.generation_number, language)}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectAddChild(editingPerson)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-primary bg-brand-primary px-3 text-xs font-medium text-brand-surface"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{c.addChildUnderBtn}</span>
                      </button>
                    </div>
                  </section>
                ) : (
                  <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-4">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                      {c.parentSection}
                    </h2>

                    {hasApprovedMembers ? (
                      <div className="space-y-3">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={parentSearch}
                            onChange={(e) => setParentSearch(e.target.value)}
                            placeholder={c.parentSearchPlaceholder}
                            className="h-10 w-full rounded-md border border-brand-border bg-brand-bg pl-9 pr-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-brand-muted">
                            {c.parentLabel} <span className="text-brand-accent">*</span>
                          </label>
                          <select
                            required
                            value={selectedParentId}
                            onChange={(e) => setSelectedParentId(e.target.value)}
                            disabled={loadingTree}
                            className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                          >
                            <option value="">{c.selectParentOption}</option>
                            {filteredParents.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.full_name}
                                {p.full_name_ne ? ` (${p.full_name_ne})` : ''} —{' '}
                                {formatGenerationHeader(p.generation_number, language)}
                                {p.bansha_number ? ` · ${p.bansha_number}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="rounded-md border border-brand-border bg-brand-bg p-3 text-xs text-brand-muted">
                          {c.firstRootNote}
                        </p>
                        <div>
                          <label className="block text-xs font-medium text-brand-muted">
                            {c.startingGenLabel}
                          </label>
                          <select
                            value={rootGeneration}
                            onChange={(e) => setRootGeneration(Number(e.target.value))}
                            className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                          >
                            {Array.from({ length: 22 }, (_, i) => i + 1).map((g) => (
                              <option key={g} value={g}>
                                {formatGenerationHeader(g, language)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Live Placement Preview */}
                    <div className="grid gap-3 rounded-md border border-brand-border bg-brand-bg p-3.5 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-brand-muted">{c.calculatedGenLabel}</p>
                        <p className="mt-0.5 text-sm font-semibold text-brand-primary">
                          {formatGenerationHeader(computedGeneration, language)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-brand-muted">{c.derivedBranchLabel}</p>
                        {selectedParent && !selectedParent.branch_index && selectedParent.generation_number === 19 ? (
                          <select
                            value={branchIndex}
                            onChange={(e) => setBranchIndex(e.target.value)}
                            className="mt-1 h-8 w-full rounded border border-brand-border bg-brand-surface px-2 text-xs"
                          >
                            <option value="">{c.selectBranchOption}</option>
                            {[1, 2, 3, 4, 5, 6].map((b) => (
                              <option key={b} value={b}>
                                {t.tree.branchPrefix} {formatLocaleNumber(b, language)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <p className="mt-0.5 text-sm font-semibold text-brand-primary">
                            {derivedBranch != null
                              ? `${t.tree.branchPrefix} ${formatLocaleNumber(derivedBranch, language)}`
                              : '—'}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-brand-muted">{c.placementPreviewLabel}</p>
                        <p className="mt-0.5 truncate text-xs font-medium text-brand-text">
                          {selectedParent ? `${selectedParent.full_name} → ` : ''}
                          {fullName.trim() || c.newMemberPlaceholder}
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {/* Member Details */}
                <section className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                    {t.member.personalSection}
                  </h2>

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
                        {t.member.gender}
                      </label>
                      <input
                        type="text"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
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
                        className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brand-muted">
                        {t.contribute.birthPrecisionLabel}
                      </label>
                      <select
                        value={birthPrecision}
                        onChange={(e) => setBirthPrecision(e.target.value as BirthDatePrecision)}
                        className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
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
                        className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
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

                  {/* Photo Upload */}
                  <div>
                    <label className="block text-xs font-medium text-brand-muted">
                      {t.admin.submissions.detail.photoLabel}
                    </label>
                    <div className="mt-1 flex flex-wrap items-center gap-4">
                      {photoPath && (
                        <div className="h-16 w-12 overflow-hidden rounded border border-brand-border bg-brand-bg">
                          <img
                            src={getPublicPhotoUrl(photoPath)}
                            alt={fullName || 'Preview'}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      )}
                      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-brand-border bg-brand-bg px-4 text-xs font-medium text-brand-primary hover:border-brand-accent">
                        <Upload className="h-4 w-4" aria-hidden="true" />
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
                      className="mt-1 w-full rounded-md border border-brand-border bg-brand-bg p-2.5 text-sm"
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
                      className="mt-1 w-full rounded-md border border-brand-border bg-brand-bg p-2.5 text-sm"
                    />
                  </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {editingPerson ? (
                    <button
                      type="button"
                      onClick={handleArchiveEditing}
                      disabled={submitting}
                      className="h-10 rounded-md border border-red-200 bg-red-50 px-4 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {t.admin.members.archiveBtn}
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2.5">
                    <a
                      href={ADMIN_ROUTES.members}
                      className="inline-flex h-10 items-center rounded-md border border-brand-border bg-brand-surface px-4 text-xs font-medium text-brand-muted"
                    >
                      {t.admin.members.detail.cancelBtn}
                    </a>
                    <button
                      type="submit"
                      disabled={submitting || fullName.trim().length < 2}
                      className={cn(
                        'h-10 rounded-md bg-brand-primary px-6 text-xs font-semibold text-brand-surface disabled:opacity-50'
                      )}
                    >
                      {submitting
                        ? '…'
                        : editingPerson
                        ? t.admin.members.detail.saveBtn
                        : c.submitBtn}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
