import { ChevronRight } from 'lucide-react';
import {
  getDemoAncestryPath,
  getDemoChildren,
  getDemoMemberById,
  getMemberDisplayName,
} from '@/data/demo-family';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';

interface StepAncestorSelectProps {
  /** Ordered array of selected ancestor IDs starting with the 20th-gen branch ID */
  selectedAncestorChain: string[];
  onChangeChain: (nextChain: string[]) => void;
}

export function StepAncestorSelect({
  selectedAncestorChain,
  onChangeChain,
}: StepAncestorSelectProps) {
  const { language, t } = useLanguage();

  const branchId = selectedAncestorChain[0];
  const latestAncestorId = selectedAncestorChain[selectedAncestorChain.length - 1];
  const latestAncestor = latestAncestorId ? getDemoMemberById(latestAncestorId) : undefined;
  const fullPath = latestAncestorId ? getDemoAncestryPath(latestAncestorId) : [];

  // Build cascading levels starting from children of the selected 20th-gen branch
  const levels: {
    levelIndex: number;
    generationNo: number;
    parentId: string;
    options: ReturnType<typeof getDemoChildren>;
    selectedChildId: string;
  }[] = [];

  if (branchId) {
    let depth = 0;
    while (depth < selectedAncestorChain.length) {
      const parentId = selectedAncestorChain[depth];
      if (!parentId) break;
      const parent = getDemoMemberById(parentId);
      const children = getDemoChildren(parentId);
      if (!parent || children.length === 0) break;

      const selectedChildId = selectedAncestorChain[depth + 1] ?? '';
      levels.push({
        levelIndex: depth + 1,
        generationNo: parent.generationNo + 1,
        parentId,
        options: children,
        selectedChildId,
      });

      if (!selectedChildId) break;
      depth += 1;
    }
  }

  const handleSelectAtLevel = (levelIndex: number, value: string) => {
    // Truncate downstream selections whenever an upstream ancestor changes
    const prefix = selectedAncestorChain.slice(0, levelIndex);
    if (value) {
      onChangeChain([...prefix, value]);
    } else {
      onChangeChain(prefix);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step2Title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          {t.contribute.step2Desc}
        </p>
      </div>

      {/* Confirmed Existing Lineage Trail */}
      {fullPath.length > 0 && (
        <div className="rounded-lg border border-brand-border bg-brand-bg/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.lineageChainLabel}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
            {fullPath.map((node, idx) => (
              <span key={node.id} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                )}
                <span
                  className={
                    idx === fullPath.length - 1
                      ? 'rounded-sm border border-brand-primary/30 bg-brand-surface px-2 py-0.5 font-semibold text-brand-primary'
                      : 'text-brand-text'
                  }
                >
                  {getMemberDisplayName(node, language)}{' '}
                  <span className="text-xs font-normal text-brand-muted">
                    ({formatGenerationHeader(node.generationNo, language)})
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Cascading Generation Selectors */}
      <div className="space-y-4">
        {levels.map((level) => (
          <div
            key={level.parentId}
            className="rounded-lg border border-brand-border bg-brand-surface p-4"
          >
            <label
              htmlFor={`ancestor-level-${level.levelIndex}`}
              className="block text-sm font-medium text-brand-primary"
            >
              {t.contribute.selectGenerationPrompt}{' '}
              <span className="font-semibold text-brand-accent">
                {formatGenerationHeader(level.generationNo, language)}
              </span>
            </label>

            <select
              id={`ancestor-level-${level.levelIndex}`}
              value={level.selectedChildId}
              onChange={(e) => handleSelectAtLevel(level.levelIndex, e.target.value)}
              className="mt-2 h-10 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            >
              <option value="">
                {level.levelIndex === 1
                  ? t.contribute.selectAncestorOption
                  : t.contribute.stopHereOption}
              </option>
              {level.options.map((child) => (
                <option key={child.id} value={child.id}>
                  {getMemberDisplayName(child, language)} —{' '}
                  {formatGenerationHeader(child.generationNo, language)}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Clear Confirmation Banner of Continuing Anchor */}
      {latestAncestor && (
        <div className="rounded-lg border border-brand-accent/50 bg-brand-accent/10 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.continuingFromLabel}
          </p>
          <p className="mt-1 text-base font-semibold text-brand-primary">
            {getMemberDisplayName(latestAncestor, language)}{' '}
            <span className="text-sm font-normal text-brand-muted">
              ({formatGenerationHeader(latestAncestor.generationNo, language)})
            </span>
          </p>
          {getDemoChildren(latestAncestor.id).length === 0 && (
            <p className="mt-1 text-xs text-brand-muted">{t.contribute.noFurtherRecorded}</p>
          )}
        </div>
      )}
    </div>
  );
}
