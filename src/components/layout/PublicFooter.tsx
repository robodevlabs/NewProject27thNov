import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';

export function PublicFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-brand-border bg-brand-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-2 md:col-span-2">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-accent" />
              <p className="text-base font-semibold text-brand-primary">{t.site.name}</p>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-brand-muted">
              {t.footer.description}
            </p>
            <p className="text-xs text-brand-muted">
              {t.footer.contactLabel}: {t.footer.contactPlaceholder}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm md:items-end">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
              <a href={PUBLIC_ROUTES.home} className="text-brand-muted hover:text-brand-primary">
                {t.nav.home}
              </a>
              <a href={PUBLIC_ROUTES.history} className="text-brand-muted hover:text-brand-primary">
                {t.nav.history}
              </a>
              <a
                href={PUBLIC_ROUTES.familyTree}
                className="text-brand-muted hover:text-brand-primary"
              >
                {t.nav.familyTree}
              </a>
              <a
                href={PUBLIC_ROUTES.contribute}
                className="text-brand-muted hover:text-brand-primary"
              >
                {t.nav.contribute}
              </a>
              <a
                href={ADMIN_ROUTES.overview}
                className="text-brand-muted hover:text-brand-primary"
              >
                {t.nav.adminPortal}
              </a>
            </nav>
            <p className="mt-2 text-xs text-brand-muted">{t.footer.maintainedBy}</p>
          </div>
        </div>

        <div className="mt-8 border-t border-brand-border pt-6 text-xs text-brand-muted">
          {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
