import { Globe } from 'lucide-react';
import { useLanguage, type Language } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';

interface LanguageSwitchProps {
  className?: string;
}

export function LanguageSwitch({ className }: LanguageSwitchProps) {
  const { language, setLanguage, t } = useLanguage();

  const options: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'ne', label: 'नेपाली' },
  ];

  return (
    <div
      role="group"
      aria-label={t.nav.languageLabel}
      className={cn(
        'inline-flex items-center rounded-md border border-brand-border bg-brand-bg p-0.5',
        className
      )}
    >
      <Globe
        className="mx-1.5 hidden h-3.5 w-3.5 text-brand-muted sm:block"
        aria-hidden="true"
      />
      {options.map((opt) => {
        const active = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-pressed={active}
            title={opt.label}
            onClick={() => setLanguage(opt.code)}
            className={cn(
              'inline-flex min-h-11 items-center justify-center rounded-sm px-2 text-xs font-medium transition-colors sm:min-h-10 sm:px-2.5',
              active
                ? 'bg-brand-primary text-brand-surface'
                : 'text-brand-muted hover:text-brand-primary'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
