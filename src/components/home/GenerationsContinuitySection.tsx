import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import type { PublicPerson } from '@/types/genealogy';

interface GenerationsContinuitySectionProps {
  allPersons: PublicPerson[];
}

export function GenerationsContinuitySection({
  allPersons,
}: GenerationsContinuitySectionProps) {
  const { language, t } = useLanguage();

  const gen21to22Count = allPersons.filter(
    (p) => p.generation_number >= 21 && p.generation_number <= 22
  ).length;

  const gen23PlusCount = allPersons.filter(
    (p) => p.generation_number >= 23
  ).length;

  const stages = [
    {
      genLabel: formatLocaleNumber(19, language),
      title: t.home.gen19Title,
      desc: t.home.gen19Desc,
      badge: t.home.genVerifiedBadge,
      isCommunity: false,
      count: null as number | null,
    },
    {
      genLabel: formatLocaleNumber(20, language),
      title: t.home.gen20Title,
      desc: t.home.gen20Desc,
      badge: t.home.genVerifiedBadge,
      isCommunity: false,
      count: null as number | null,
    },
    {
      genLabel: `${formatLocaleNumber(21, language)}–${formatLocaleNumber(22, language)}`,
      title: t.home.gen21to22Title,
      desc: t.home.gen21to22Desc,
      badge: t.home.genVerifiedBadge,
      isCommunity: false,
      count: gen21to22Count > 0 ? gen21to22Count : null,
    },
    {
      genLabel: `${formatLocaleNumber(23, language)}+`,
      title: t.home.gen23PlusTitle,
      desc: t.home.gen23PlusDesc,
      badge: t.home.genCommunityBadge,
      isCommunity: true,
      count: gen23PlusCount > 0 ? gen23PlusCount : null,
    },
  ];

  return (
    <section className="border-b border-brand-border bg-brand-surface">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
            {t.home.generationsEyebrow}
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-medium text-brand-primary sm:text-4xl">
            {t.home.generationsTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
            {t.home.generationsSubtitle}
          </p>
        </div>

        {/* Horizontal Generational Continuum */}
        <div className="relative mt-12">
          {/* Connecting timeline rail (desktop) */}
          <div
            aria-hidden="true"
            className="absolute left-6 right-6 top-6 hidden h-px bg-brand-border lg:block"
          />

          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map((stage) => (
              <li
                key={stage.genLabel}
                className="relative flex flex-col justify-between rounded-xl border border-brand-border bg-brand-bg p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-brand-accent/60 bg-brand-surface px-3 font-editorial text-base font-semibold text-brand-primary">
                      {stage.genLabel}
                    </span>

                    <span
                      className={
                        stage.isCommunity
                          ? 'rounded-sm border border-brand-accent/40 bg-brand-accent/15 px-2 py-0.5 text-[11px] font-medium text-brand-primary'
                          : 'rounded-sm border border-brand-border bg-brand-surface px-2 py-0.5 text-[11px] font-medium text-brand-muted'
                      }
                    >
                      {stage.badge}
                    </span>
                  </div>

                  <h3 className="font-editorial mt-5 text-xl font-medium text-brand-primary">
                    {stage.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                    {stage.desc}
                  </p>
                </div>

                {stage.count !== null && (
                  <p className="mt-4 border-t border-brand-border pt-3 text-xs font-medium text-brand-primary">
                    {formatLocaleNumber(stage.count, language)}{' '}
                    {t.home.branchDescendantsSuffix}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
