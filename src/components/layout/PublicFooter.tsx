import { PUBLIC_ROUTES } from '@/constants/routes';
import { useLanguage } from '@/hooks/use-language';

export function PublicFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-brand-border bg-brand-surface">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Subtle archival lineage divider */}
        <div className="mb-6 flex items-center gap-3 sm:mb-8" aria-hidden="true">
          <span className="h-px flex-1 bg-brand-border" />
          <svg
            width="44"
            height="14"
            viewBox="0 0 44 14"
            fill="none"
            className="text-brand-accent"
          >
            <circle cx="22" cy="3" r="2" fill="currentColor" />
            <path
              d="M22 5V8M22 8H6V12M22 8H14V12M22 8V12M22 8H30V12M22 8H38V12"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.6"
            />
          </svg>
          <span className="h-px flex-1 bg-brand-border" />
        </div>

        <div className="grid gap-6 md:grid-cols-3 md:gap-8">
          <div className="space-y-2.5 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-brand-accent" />
              <p className="font-editorial text-base font-semibold text-brand-primary sm:text-lg">
                {t.site.name}
              </p>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-brand-muted">
              {t.footer.description}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm md:items-end">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-0">
              <a
                href={PUBLIC_ROUTES.home}
                className="inline-flex min-h-11 items-center text-brand-muted hover:text-brand-primary"
              >
                {t.nav.home}
              </a>
              <a
                href={PUBLIC_ROUTES.history}
                className="inline-flex min-h-11 items-center text-brand-muted hover:text-brand-primary"
              >
                {t.nav.history}
              </a>
              <a
                href={PUBLIC_ROUTES.familyTree}
                className="inline-flex min-h-11 items-center text-brand-muted hover:text-brand-primary"
              >
                {t.nav.familyTree}
              </a>
              <a
                href={PUBLIC_ROUTES.contribute}
                className="inline-flex min-h-11 items-center text-brand-muted hover:text-brand-primary"
              >
                {t.nav.contribute}
              </a>
            </nav>
            <p className="text-xs text-brand-muted">{t.footer.maintainedBy}</p>
          </div>
        </div>

        <div className="mt-6 border-t border-brand-border pt-5 text-sm text-brand-muted sm:mt-8 sm:pt-6">
          {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
