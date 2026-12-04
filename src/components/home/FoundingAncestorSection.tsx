import { ArrowRight } from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import { formatGenerationHeader, formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { getPublicPhotoUrl } from '@/services/storage.service';
import type { PublicPerson } from '@/types/genealogy';
import { getPublicMemberName } from './helpers';

interface FoundingAncestorSectionProps {
  sirapati: PublicPerson | null;
}

export function FoundingAncestorSection({ sirapati }: FoundingAncestorSectionProps) {
  const { language, t } = useLanguage();

  const displayName = sirapati
    ? getPublicMemberName(sirapati, language)
    : t.home.sirapatiTitle;

  const photoUrl = sirapati?.photo_path
    ? getPublicPhotoUrl(sirapati.photo_path)
    : '/images/basistharishi.jpg';

  return (
    <section className="border-b border-brand-border bg-brand-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid items-center gap-8 md:grid-cols-12 md:gap-10 lg:gap-14">
          {/* Left: Approved Photo OR Refined Typographic Archival Plate */}
          <div className="md:col-span-5">
            {photoUrl ? (
              <figure className="mx-auto max-w-sm overflow-hidden rounded-xl border border-brand-border bg-brand-bg p-3 md:max-w-none">
                <div className="aspect-4/5 overflow-hidden rounded-lg bg-brand-surface">
                  <img
                    src={photoUrl}
                    alt={displayName}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <figcaption className="mt-3 flex items-center justify-between px-1 text-xs text-brand-muted">
                  <span>{displayName}</span>
                  <span>{formatGenerationHeader(19, language)}</span>
                </figcaption>
              </figure>
            ) : (
              <div className="rounded-xl border border-brand-border bg-brand-bg p-4 sm:p-5">
                <div className="flex flex-col items-center justify-center rounded-lg border border-brand-accent/40 bg-brand-surface px-6 py-12 text-center">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-accent">
                    {formatGenerationHeader(19, language)}
                  </span>

                  <div className="my-5 h-px w-16 bg-brand-accent/40" aria-hidden="true" />

                  <p className="font-editorial text-3xl font-medium text-brand-primary sm:text-4xl">
                    {displayName}
                  </p>

                  {sirapati?.full_name_ne && language === 'en' && (
                    <p className="mt-2 text-base text-brand-muted">
                      {sirapati.full_name_ne}
                    </p>
                  )}

                  {/* Six-branch archival emblem */}
                  <div className="mt-7 flex items-center gap-2" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-brand-accent/70"
                      />
                    ))}
                  </div>

                  <p className="mt-4 text-xs uppercase tracking-widest text-brand-muted">
                    {t.home.sirapatiPlateNote}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Editorial Narrative */}
          <div className="md:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
              {t.home.sirapatiSubtitle}
            </p>
            <h2 className="font-editorial mt-3 text-3xl font-medium text-brand-primary sm:text-4xl">
              {displayName}
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-muted">
              {sirapati?.biography_summary && language === 'en'
                ? sirapati.biography_summary
                : sirapati?.biography_summary_ne && language === 'ne'
                ? sirapati.biography_summary_ne
                : t.home.sirapatiBody}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-brand-border pt-6 text-sm">
              <div>
                <span className="block text-xs text-brand-muted">
                  {t.tree.generationLabel}
                </span>
                <span className="font-editorial text-lg font-semibold text-brand-primary">
                  {formatLocaleNumber(19, language)}
                </span>
              </div>
              <span className="h-8 w-px bg-brand-border" aria-hidden="true" />
              <div>
                <span className="block text-xs text-brand-muted">
                  {t.home.branchesTitle}
                </span>
                <span className="font-editorial text-lg font-semibold text-brand-primary">
                  {formatLocaleNumber(6, language)}
                </span>
              </div>
            </div>

            <div className="mt-7">
              <a
                href={PUBLIC_ROUTES.history}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary transition-colors hover:text-brand-accent"
              >
                <span>{t.home.sirapatiHistoryLink}</span>
                <ArrowRight className="h-4 w-4 text-brand-accent" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
