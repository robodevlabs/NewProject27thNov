import { Check } from 'lucide-react';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';
import type { RegistrationStep } from './types';

interface StepProgressBarProps {
  currentStep: RegistrationStep;
  maxCompletedStep: number;
  onStepClick: (step: RegistrationStep) => void;
}

export function StepProgressBar({
  currentStep,
  maxCompletedStep,
  onStepClick,
}: StepProgressBarProps) {
  const { language, t } = useLanguage();
  const labels = t.contribute.stepLabels as readonly string[];

  return (
    <nav aria-label="Registration progress" className="w-full">
      {/* Compact mobile summary */}
      <div className="flex items-center justify-between text-[11px] sm:hidden">
        <span className="font-semibold text-brand-primary">
          {t.contribute.stepPrefix} {formatLocaleNumber(currentStep, language)}{' '}
          {t.contribute.ofPrefix} {formatLocaleNumber(labels.length, language)}
        </span>
        <span className="font-medium text-brand-accent">{labels[currentStep - 1]}</span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-brand-border/70 sm:hidden">
        <div
          className="h-full bg-brand-primary transition-all duration-300"
          style={{ width: `${(currentStep / labels.length) * 100}%` }}
        />
      </div>

      {/* Desktop & tablet editorial step bar */}
      <ol className="hidden grid-cols-5 gap-2 sm:grid">
        {labels.map((label, index) => {
          const stepNumber = (index + 1) as RegistrationStep;
          const isCurrent = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;
          const isReachable = stepNumber <= maxCompletedStep + 1 && stepNumber <= currentStep;

          return (
            <li key={label} className="relative">
              <button
                type="button"
                disabled={!isReachable}
                onClick={() => isReachable && onStepClick(stepNumber)}
                className={cn(
                  'group flex w-full flex-col items-start rounded-md border px-3 py-2.5 text-left transition-colors',
                  isCurrent
                    ? 'border-brand-primary bg-brand-primary text-brand-surface'
                    : isCompleted
                    ? 'border-brand-accent/60 bg-brand-surface text-brand-primary hover:border-brand-accent'
                    : 'border-brand-border bg-brand-bg/60 text-brand-muted cursor-default'
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={cn(
                      'text-[11px] font-semibold tracking-wider uppercase',
                      isCurrent
                        ? 'text-brand-accent'
                        : isCompleted
                        ? 'text-brand-accent'
                        : 'text-brand-muted'
                    )}
                  >
                    {formatLocaleNumber(stepNumber, language).padStart(2, '0')}
                  </span>
                  {isCompleted && (
                    <Check className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
                  )}
                </div>
                <span className="mt-1 line-clamp-1 text-xs font-medium">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
