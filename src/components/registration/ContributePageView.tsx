import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DEMO_FAMILY_MEMBERS, getMemberDisplayName } from '@/data/demo-family';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';

export function ContributePageView() {
  const { language, t } = useLanguage();
  const [previewSubmitted, setPreviewSubmitted] = React.useState(false);

  const sixBranches = DEMO_FAMILY_MEMBERS.filter((m) => m.generationNo === 20);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-brand-border pb-8">
        <div className="inline-flex items-center gap-2 rounded-sm border border-brand-accent/40 bg-brand-accent/10 px-2.5 py-1 text-xs font-medium text-brand-primary">
          {t.contribute.previewBadge}
        </div>
        <h1 className="mt-3 text-3xl font-bold text-brand-primary sm:text-4xl">
          {t.contribute.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
          {t.contribute.subtitle}
        </p>
      </header>

      {/* 3-Step Guide */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold text-brand-primary">
          {t.contribute.howItWorksTitle}
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {(t.contribute.steps as readonly { step: string; title: string; description: string }[]).map((item) => (
            <div
              key={item.step}
              className="rounded-lg border border-brand-border bg-brand-surface p-5"
            >
              <span className="text-xs font-bold tracking-wider text-brand-accent">
                {item.step}
              </span>
              <h3 className="mt-2 text-base font-semibold text-brand-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Mock Registration Form Preview */}
      <section className="mt-10 rounded-lg border border-brand-border bg-brand-surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-brand-primary">
          {t.contribute.formPreviewTitle}
        </h2>
        <p className="mt-1 text-sm text-brand-muted">{t.contribute.formPreviewDesc}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPreviewSubmitted(true);
          }}
          className="mt-6 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preview-submitter" className="block text-sm font-medium text-brand-primary">
                {t.contribute.submitterName}
              </label>
              <input
                id="preview-submitter"
                type="text"
                defaultValue="Demo Submitter"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              />
            </div>

            <div>
              <label htmlFor="preview-email" className="block text-sm font-medium text-brand-primary">
                {t.contribute.submitterEmail}
              </label>
              <input
                id="preview-email"
                type="email"
                defaultValue="family@example.org"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preview-branch" className="block text-sm font-medium text-brand-primary">
                {t.contribute.branchSelect}
              </label>
              <select
                id="preview-branch"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              >
                {sixBranches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {getMemberDisplayName(branch, language)} ({branch.bangshaNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="preview-gen" className="block text-sm font-medium text-brand-primary">
                {t.contribute.generationSelect}
              </label>
              <select
                id="preview-gen"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              >
                {[23, 24, 25, 26].map((gen) => (
                  <option key={gen} value={gen}>
                    {t.tree.generationPrefix} {formatLocaleNumber(gen, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preview-member" className="block text-sm font-medium text-brand-primary">
                {t.contribute.memberName}
              </label>
              <input
                id="preview-member"
                type="text"
                defaultValue="Demo Descendant"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              />
            </div>

            <div>
              <label htmlFor="preview-dob" className="block text-sm font-medium text-brand-primary">
                {t.contribute.dobInput}
              </label>
              <input
                id="preview-dob"
                type="text"
                defaultValue="1998 (AD)"
                className="mt-1.5 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-md bg-brand-primary px-5 text-sm font-medium text-brand-surface hover:bg-brand-primary/90"
            >
              {t.contribute.previewSubmit}
            </button>
          </div>

          {previewSubmitted && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-md border border-brand-accent/40 bg-brand-accent/10 p-3.5 text-sm text-brand-primary"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
              <span>{t.contribute.previewSubmittedMsg}</span>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
