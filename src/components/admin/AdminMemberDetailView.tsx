import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ADMIN_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';
import { AdminShell } from '@/components/layout/AdminShell';
import { getPersonById, updatePersonAdmin, type PersonDetail } from '@/services/admin.service';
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

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <div>
          <a
            href={ADMIN_ROUTES.members}
            className="text-xs font-medium text-brand-primary hover:text-brand-accent"
          >
            {t.admin.members.detail.backToList}
          </a>
          <h1 className="mt-1 text-2xl font-bold text-brand-primary">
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
          <div className="rounded-lg border border-brand-border bg-brand-surface p-8 text-center text-sm text-brand-muted">
            {t.admin.emptyState}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <section className="rounded-lg border border-brand-border bg-brand-surface p-6 space-y-4">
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
            <section className="rounded-lg border border-brand-border bg-brand-surface p-6 space-y-4">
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

            <div className="flex items-center justify-end gap-3">
              <a
                href={ADMIN_ROUTES.members}
                className="inline-flex h-10 items-center rounded-md border border-brand-border bg-brand-surface px-4 text-xs font-medium text-brand-muted"
              >
                {t.admin.members.detail.cancelBtn}
              </a>
              <button
                type="submit"
                disabled={saving || !fullName.trim()}
                className="h-10 rounded-md bg-brand-primary px-6 text-xs font-medium text-brand-surface disabled:opacity-50"
              >
                {saving ? '…' : t.admin.members.detail.saveBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
