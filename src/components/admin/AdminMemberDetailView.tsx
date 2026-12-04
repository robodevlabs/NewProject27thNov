import * as React from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import {
  getApprovedPhotoUrl,
  getPersonById,
  removeApprovedMemberPhoto,
  updatePersonAdmin,
  uploadApprovedMemberPhoto,
  type PersonDetail,
} from '@/services/admin.service';
import { getApprovedPhotoSrc, getPersonInitials } from '@/lib/genealogy/person-helpers';
import {
  optimizePortraitImage,
  validateImageFile,
} from '@/lib/utils/image-upload';
import { DetailPageSkeleton } from '@/components/admin/AdminSkeletons';

interface AdminMemberDetailViewProps {
  currentPath: string;
}

export function AdminMemberDetailView({ currentPath }: AdminMemberDetailViewProps) {
  const { t } = useLanguage();
  const [memberId, setMemberId] = React.useState('');
  const [detail, setDetail] = React.useState<PersonDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  // Photo management state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [pendingPhotoFile, setPendingPhotoFile] = React.useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = React.useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = React.useState<'uploading' | 'removing' | null>(null);
  const [photoError, setPhotoError] = React.useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = React.useState<string | null>(null);
  const [confirmingRemovePhoto, setConfirmingRemovePhoto] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
    };
  }, [pendingPreviewUrl]);

  // Public fields
  const [fullName, setFullName] = React.useState('');
  const [fullNameNe, setFullNameNe] = React.useState('');
  const [banshaNumber, setBanshaNumber] = React.useState('');
  const [birthDate, setBirthDate] = React.useState('');
  const [deathDate, setDeathDate] = React.useState('');
  const [gender, setGender] = React.useState('');
  const [occupation, setOccupation] = React.useState('');
  const [biography, setBiography] = React.useState('');
  const [isLiving, setIsLiving] = React.useState<string>('unknown');

  // Private fields
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [currentLocation, setCurrentLocation] = React.useState('');
  const [permanentAddress, setPermanentAddress] = React.useState('');
  const [notes, setNotes] = React.useState('');

  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id') ?? '';
    setMemberId(id);
  }, []);

  React.useEffect(() => {
    if (!memberId) return;
    let mounted = true;
    setLoading(true);
    getPersonById(memberId).then((res) => {
      if (!mounted) return;
      setDetail(res);
      if (res) {
        setFullName(res.full_name);
        setFullNameNe(res.full_name_ne ?? '');
        setBanshaNumber(res.bansha_number ?? '');
        setBirthDate(res.birth_date ?? '');
        setDeathDate(res.death_date ?? '');
        setGender(res.gender ?? '');
        setOccupation(res.occupation ?? '');
        setBiography(res.biography_summary ?? '');
        setIsLiving(res.is_living === true ? 'true' : res.is_living === false ? 'false' : 'unknown');

        setEmail(res.private_details?.email ?? '');
        setPhone(res.private_details?.phone ?? '');
        setCurrentLocation(res.private_details?.current_location ?? '');
        setPermanentAddress(res.private_details?.permanent_address ?? '');
        setNotes(res.private_details?.notes ?? '');
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [memberId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    setError(null);
    setSaved(false);

    const personPatch = {
      full_name: fullName.trim(),
      full_name_ne: fullNameNe.trim() || null,
      bansha_number: banshaNumber.trim() || null,
      birth_date: birthDate.trim() || null,
      death_date: deathDate.trim() || null,
      gender: gender.trim() || null,
      occupation: occupation.trim() || null,
      biography_summary: biography.trim() || null,
      is_living: isLiving === 'true' ? true : isLiving === 'false' ? false : null,
    };

    const privatePatch = {
      email: email.trim() || null,
      phone: phone.trim() || null,
      current_location: currentLocation.trim() || null,
      permanent_address: permanentAddress.trim() || null,
      notes: notes.trim() || null,
    };

    const { error: err } = await updatePersonAdmin(detail.id, personPatch, privatePatch);
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    setSaved(true);
  };

  const clearPendingPreview = () => {
    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl);
    }
    setPendingPhotoFile(null);
    setPendingPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setPhotoSuccess(null);
    setConfirmingRemovePhoto(false);

    const validationError = validateImageFile(file, {
      invalidType: t.contribute.photoInvalidType,
      fileTooLarge: t.contribute.photoTooLarge,
    });
    if (validationError) {
      setPhotoError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl);
    }
    setPendingPhotoFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  const handleConfirmPhotoUpload = async () => {
    if (!detail || !pendingPhotoFile || photoBusy) return;

    setPhotoBusy('uploading');
    setPhotoError(null);
    setPhotoSuccess(null);

    const oldPhotoPath = detail.photo_path;

    try {
      const optimized = await optimizePortraitImage(pendingPhotoFile);
      const { path: newPath, error: uploadErr } = await uploadApprovedMemberPhoto(optimized);
      if (uploadErr || !newPath) {
        setPhotoError(uploadErr ?? t.contribute.photoUploadError);
        return;
      }

      const { data: updated, error: dbErr } = await updatePersonAdmin(
        detail.id,
        { photo_path: newPath },
        {}
      );

      if (dbErr) {
        // Clean up newly uploaded file since DB update failed
        await removeApprovedMemberPhoto(newPath).catch(() => undefined);
        setPhotoError(dbErr);
        return;
      }

      // Remove previous storage object only after new upload + DB update both succeeded
      if (oldPhotoPath && oldPhotoPath !== newPath) {
        await removeApprovedMemberPhoto(oldPhotoPath).catch(() => undefined);
      }

      setDetail((prev) =>
        prev ? { ...prev, ...(updated ?? {}), photo_path: newPath } : prev
      );
      clearPendingPreview();
      setPhotoSuccess(t.admin.members.detail.photoUploadedSuccess);
    } finally {
      setPhotoBusy(null);
    }
  };

  const handleConfirmRemovePhoto = async () => {
    if (!detail || !detail.photo_path || photoBusy) return;

    setPhotoBusy('removing');
    setPhotoError(null);
    setPhotoSuccess(null);

    const oldPhotoPath = detail.photo_path;

    try {
      const { data: updated, error: dbErr } = await updatePersonAdmin(
        detail.id,
        { photo_path: null },
        {}
      );

      if (dbErr) {
        setPhotoError(dbErr);
        return;
      }

      await removeApprovedMemberPhoto(oldPhotoPath).catch(() => undefined);

      setDetail((prev) =>
        prev ? { ...prev, ...(updated ?? {}), photo_path: null } : prev
      );
      setConfirmingRemovePhoto(false);
      setPhotoSuccess(t.admin.members.detail.photoRemovedSuccess);
    } finally {
      setPhotoBusy(null);
    }
  };

  const d = t.admin.members.detail;
  const currentPhotoSrc = detail
    ? getApprovedPhotoSrc(detail) ??
      (detail.photo_path ? getApprovedPhotoUrl(detail.photo_path) : null)
    : null;
  const displayedPhotoSrc = pendingPreviewUrl ?? currentPhotoSrc;

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <div>
          <a
            href={ADMIN_ROUTES.members}
            className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary hover:text-brand-accent"
          >
            {t.admin.members.detail.backToList}
          </a>
          <h1 className="mt-1 text-xl font-bold text-brand-primary sm:text-2xl">
            {t.admin.members.detail.title}
          </h1>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-md border border-brand-primary/25 bg-brand-primary/10 px-4 py-2.5 text-xs font-medium text-brand-primary">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{t.admin.members.detail.savedSuccess}</span>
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
            {/* Profile Photograph Management */}
            <section className="rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                  {d.photoSection}
                </h2>
                <span className="text-xs text-brand-muted">{d.photoHint}</span>
              </div>

              {photoError && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {photoError}
                </div>
              )}
              {photoSuccess && (
                <div className="mt-3 flex items-center gap-2 rounded-md border border-brand-primary/25 bg-brand-primary/10 px-3.5 py-2 text-xs font-medium text-brand-primary">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{photoSuccess}</span>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-brand-bg">
                  {displayedPhotoSrc ? (
                    <img
                      src={displayedPhotoSrc}
                      alt={detail.full_name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-center text-brand-muted">
                      <span className="font-editorial text-2xl font-semibold text-brand-primary">
                        {getPersonInitials(detail.full_name)}
                      </span>
                      <ImageIcon className="mt-1 h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  {!detail.photo_path && !pendingPreviewUrl && (
                    <p className="text-xs text-brand-muted">{d.photoEmpty}</p>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectPhoto}
                    disabled={photoBusy !== null}
                    className="sr-only"
                    id="admin-member-photo-input"
                  />

                  {pendingPreviewUrl ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleConfirmPhotoUpload}
                        disabled={photoBusy !== null}
                        className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 disabled:opacity-50 sm:h-10 sm:text-xs"
                      >
                        {photoBusy === 'uploading' ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Upload className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>
                          {photoBusy === 'uploading' ? d.photoUploading : d.photoConfirmUploadBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={clearPendingPreview}
                        disabled={photoBusy !== null}
                        className="inline-flex h-11 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3.5 text-sm font-medium text-brand-primary hover:border-brand-accent disabled:opacity-50 sm:h-10 sm:text-xs"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>{d.photoCancelPreviewBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label
                        htmlFor="admin-member-photo-input"
                        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-semibold text-brand-surface hover:bg-brand-primary/90 sm:h-10 sm:text-xs"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>{detail.photo_path ? d.photoReplaceBtn : d.photoUploadBtn}</span>
                      </label>

                      {detail.photo_path && !confirmingRemovePhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoError(null);
                            setPhotoSuccess(null);
                            setConfirmingRemovePhoto(true);
                          }}
                          disabled={photoBusy !== null}
                          className="inline-flex h-11 items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 sm:h-10 sm:text-xs"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>{d.photoRemoveBtn}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {confirmingRemovePhoto && (
                    <div className="rounded-md border border-red-200 bg-red-50/70 p-3">
                      <p className="text-xs font-medium text-red-800">{d.photoRemoveConfirmMsg}</p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmRemovePhoto}
                          disabled={photoBusy !== null}
                          className="inline-flex h-11 items-center gap-1.5 rounded-md bg-red-700 px-3.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50 sm:h-9 sm:text-xs"
                        >
                          {photoBusy === 'removing' && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          )}
                          <span>
                            {photoBusy === 'removing' ? d.photoRemoving : d.photoConfirmRemoveBtn}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingRemovePhoto(false)}
                          disabled={photoBusy !== null}
                          className="inline-flex h-11 items-center rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-9 sm:text-xs"
                        >
                          {d.cancelBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <form onSubmit={handleSave} className="space-y-6">
            <section className="space-y-4 rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                {t.member.personalSection}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.member.fullNameEn}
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
                    {t.member.generation}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={detail.generation_number}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg/60 px-3 text-sm text-brand-muted"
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
                    {t.member.occupation}
                  </label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.contribute.livingStatusLabel}
                  </label>
                  <select
                    value={isLiving}
                    onChange={(e) => setIsLiving(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  >
                    <option value="true">{t.contribute.livingOptions.living}</option>
                    <option value="false">{t.contribute.livingOptions.deceased}</option>
                    <option value="unknown">{t.contribute.livingOptions.unknown}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-brand-muted">
                  {t.member.biography}
                </label>
                <textarea
                  rows={3}
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  className="mt-1 w-full rounded-md border border-brand-border bg-brand-bg p-3 text-sm"
                />
              </div>
            </section>

            {/* Private Details */}
            <section className="space-y-4 rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-accent">
                {t.admin.members.detail.privateSection}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.member.email}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.member.phone}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.member.currentAddress}
                  </label>
                  <input
                    type="text"
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-muted">
                    {t.member.permanentAddress}
                  </label>
                  <input
                    type="text"
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-brand-muted">
                  Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-md border border-brand-border bg-brand-bg p-3 text-sm"
                />
              </div>
            </section>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <a
                href={ADMIN_ROUTES.members}
                className="inline-flex h-11 w-full items-center justify-center rounded-md border border-brand-border bg-brand-surface px-4 text-sm font-medium text-brand-muted sm:h-10 sm:w-auto sm:text-xs"
              >
                {t.admin.members.detail.cancelBtn}
              </a>
              <button
                type="submit"
                disabled={saving || !fullName.trim()}
                className="h-11 w-full rounded-md bg-brand-primary px-6 text-sm font-medium text-brand-surface disabled:opacity-50 sm:h-10 sm:w-auto sm:text-xs"
              >
                {saving ? '…' : t.admin.members.detail.saveBtn}
              </button>
            </div>
          </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
