import { useLanguage } from '@/hooks/use-language';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminShell } from '@/components/layout/AdminShell';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';

interface AdminSettingsViewProps {
  currentPath: string;
}

export function AdminSettingsView({ currentPath }: AdminSettingsViewProps) {
  const { t } = useLanguage();
  const { session, adminProfile } = useAdminAuth();

  return (
    <AdminShell currentPath={currentPath}>
      <div className="space-y-6">
        <header>
          <h1 className="text-xl font-bold text-brand-primary sm:text-2xl">{t.admin.settings.title}</h1>
          <p className="mt-1 text-sm text-brand-muted">{t.admin.settings.subtitle}</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Admin Profile */}
          <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-6">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.admin.settings.profileSection}
            </h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-brand-muted">Display Name</dt>
                <dd className="mt-0.5 font-medium text-brand-text">
                  {adminProfile?.display_name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-brand-muted">Email</dt>
                <dd className="mt-0.5 font-mono text-xs text-brand-text">
                  {session?.user?.email ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-brand-muted">Role</dt>
                <dd className="mt-0.5">
                  <span className="inline-flex rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 font-mono text-xs font-medium uppercase text-brand-primary">
                    {adminProfile?.role ?? '—'}
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          {/* Language Preference */}
          <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-4 sm:p-6">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.admin.settings.languageSection}
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-brand-muted">{t.nav.languageLabel}</span>
              <LanguageSwitch />
            </div>
          </section>

          {/* Platform Information */}
          <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-3 sm:p-6">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.admin.settings.platformSection}
            </h2>
            <p className="text-sm font-medium text-brand-text">{t.site.name}</p>
            <p className="text-xs text-brand-muted">{t.site.tagline}</p>
          </section>

          {/* Admin Provisioning Guide */}
          <section className="rounded-lg border border-brand-border bg-brand-surface p-4 space-y-3 sm:p-6">
            <h2 className="text-base font-semibold text-brand-primary">
              {t.admin.settings.provisioningSection}
            </h2>
            <p className="whitespace-pre-line text-xs leading-relaxed text-brand-muted">
              {t.admin.settings.provisioningDesc}
            </p>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
