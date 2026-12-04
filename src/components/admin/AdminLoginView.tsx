import * as React from 'react';
import { useLanguage } from '@/hooks/use-language';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';

export function AdminLoginView() {
  const { t } = useLanguage();
  const { signIn, loading, session } = useAdminAuth();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Redirect if already authenticated
  React.useEffect(() => {
    if (!loading && session) {
      window.location.href = ADMIN_ROUTES.overview;
    }
  }, [loading, session]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const err = await signIn(email.trim(), password);
    if (err) {
      setError(err);
      setSubmitting(false);
    } else {
      window.location.href = ADMIN_ROUTES.overview;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg">
        <span className="text-sm text-brand-muted">{t.admin.loadingData}</span>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-10 sm:py-16">
      <div className="w-full max-w-sm rounded-lg border border-brand-border bg-brand-surface p-6 shadow-xs sm:p-8">
        {/* Brand mark */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-bg">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-accent" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {t.admin.login.eyebrow}
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-primary sm:text-2xl">
            {t.admin.login.title}
          </h1>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-brand-primary">
              {t.admin.login.emailLabel}
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.admin.login.emailPlaceholder}
              className="mt-1 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-base text-brand-text placeholder:text-brand-muted/60 focus:border-brand-primary focus:outline-none sm:h-10 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-brand-primary">
              {t.admin.login.passwordLabel}
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-base text-brand-text placeholder:text-brand-muted/60 focus:border-brand-primary focus:outline-none sm:h-10 sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !email || !password}
            className="h-11 w-full rounded-md bg-brand-primary text-sm font-medium text-brand-surface transition-opacity disabled:opacity-50 sm:h-10"
          >
            {submitting ? t.admin.login.signingInBtn : t.admin.login.submitBtn}
          </button>
        </form>

        <div className="mt-6 border-t border-brand-border pt-5 text-center">
          <a
            href={PUBLIC_ROUTES.home}
            className="inline-flex min-h-11 items-center text-sm font-medium text-brand-primary hover:text-brand-accent"
          >
            {t.admin.login.returnToPublic}
          </a>
        </div>
      </div>
    </div>
  );
}
