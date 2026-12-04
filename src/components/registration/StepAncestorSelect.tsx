import { ChevronRight } from 'lucide-react';
import {
  formatGenerationHeader,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import { buildAncestryPath, getPublicDisplayName } from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';

interface StepAncestorSelectProps {
  personMap: Map<string, PublicPerson>;
  childrenMap: Map<string, PublicPerson[]>;
  selectedBranchIndex: number | null;
  /** Ordered array of selected approved ancestor IDs starting with the 20th-gen branch ID */
  selectedAncestorChain: string[];
  onChangeChain: (nextChain: string[]) => void;
}

export function StepAncestorSelect({
  personMap,
  childrenMap,
  selectedBranchIndex,
  selectedAncestorChain,
  onChangeChain,
}: StepAncestorSelectProps) {
  const { language, t } = useLanguage();

  const branchId = selectedAncestorChain[0];
  const latestAncestorId = selectedAncestorChain[selectedAncestorChain.length - 1];
  const latestAncestor = latestAncestorId ? personMap.get(latestAncestorId) : undefined;
  const fullPath = latestAncestorId ? buildAncestryPath(latestAncestorId, personMap) : [];

  const levels: {
    levelIndex: number;
    generationNo: number;
    parentId: string;
    options: PublicPerson[];
    selectedChildId: string;
  }[] = [];

  if (branchId) {
    let depth = 0;
    while (depth < selectedAncestorChain.length) {
      const parentId = selectedAncestorChain[depth];
      if (!parentId) break;
      const parent = personMap.get(parentId);
      const children = childrenMap.get(parentId) ?? [];
      if (!parent || children.length === 0) break;

      const selectedChildId = selectedAncestorChain[depth + 1] ?? '';
      levels.push({
        levelIndex: depth + 1,
        generationNo: parent.generation_number + 1,
        parentId,
        options: children,
        selectedChildId,
      });

      if (!selectedChildId) break;
      depth += 1;
    }
  }

  const handleSelectAtLevel = (levelIndex: number, value: string) => {
    const prefix = selectedAncestorChain.slice(0, levelIndex);
    if (value) {
      onChangeChain([...prefix, value]);
    } else {
      onChangeChain(prefix);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-brand-primary sm:text-2xl">
          {t.contribute.step2Title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-brand-muted">
          {t.contribute.step2Desc}
        </p>
      </div>

      {/* Confirmed Existing Lineage Trail */}
      {fullPath.length > 0 && (
        <div className="rounded-lg border border-brand-border bg-brand-bg/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.lineageChainLabel}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-base">
            {fullPath.map((node, idx) => (
              <span key={node.id} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight className="h-4 w-4 text-brand-muted" aria-hidden="true" />
                )}
                <span
                  className={
                    idx === fullPath.length - 1
                      ? 'rounded-sm border border-brand-primary/30 bg-brand-surface px-2.5 py-0.5 font-semibold text-brand-primary'
                      : 'text-brand-text'
                  }
                >
                  {getPublicDisplayName(node, language)}{' '}
                  <span className="text-xs font-normal text-brand-muted">
                    ({formatGenerationHeader(node.generation_number, language)})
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
              className="block text-base font-medium text-brand-primary"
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
              className="mt-2.5 h-11 w-full rounded-md border border-brand-border bg-brand-bg px-3 text-base text-brand-text focus:border-brand-primary focus:outline-none sm:h-12"
            >
              <option value="">
                {level.levelIndex === 1
                  ? t.contribute.selectAncestorOption
                  : t.contribute.stopHereOption}
              </option>
              {level.options.map((child) => {
                const posText =
                  child.sibling_order != null && level.options.length >= 2
                    ? ` · ${formatSiblingPosition(child.sibling_order, level.options.length, language)}`
                    : '';
                return (
                  <option key={child.id} value={child.id}>
                    {getPublicDisplayName(child, language)} —{' '}
                    {formatGenerationHeader(child.generation_number, language)}
                    {posText}
                  </option>
                );
              })}
            </select>
          </div>
        ))}
      </div>

      {/* Continuing Anchor Confirmation */}
      {latestAncestor ? (
        <div className="rounded-lg border border-brand-accent/50 bg-brand-accent/10 p-3 sm:p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            {t.contribute.continuingFromLabel}
          </p>
          <p className="mt-1 text-lg font-semibold text-brand-primary">
            {getPublicDisplayName(latestAncestor, language)}{' '}
            <span className="text-sm font-normal text-brand-muted">
              ({formatGenerationHeader(latestAncestor.generation_number, language)})
            </span>
          </p>
          {(childrenMap.get(latestAncestor.id) ?? []).length === 0 && (
            <p className="mt-1 text-sm text-brand-muted">{t.contribute.noFurtherRecorded}</p>
          )}
        </div>
      ) : (
        selectedBranchIndex !== null && (
          <div className="rounded-lg border border-brand-accent/50 bg-brand-accent/10 p-3 sm:p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
              {t.contribute.continuingFromLabel}
            </p>
            <p className="mt-1 text-lg font-semibold text-brand-primary">
              {formatSiblingPosition(selectedBranchIndex, 6, language)} ·{' '}
              {formatGenerationHeader(20, language)}
            </p>
            <p className="mt-1 text-sm text-brand-muted">{t.contribute.noFurtherRecorded}</p>
          </div>
        )
      )}
    </div>
  );
}
