import * as React from 'react';
import { ChevronDown, ChevronRight, User } from 'lucide-react';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import {
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

const BRANCHES = [1, 2, 3, 4, 5, 6] as const;

interface MobileVerticalTreeProps {
  root: PublicPerson | null;
  childrenMap: Map<string, PublicPerson[]>;
  expandedIds: Set<string>;
  selectedId: string | null;
  matchedIds: Set<string>;
  activeBranchFilter: number | 'all';
  activeGenFilter: number | 'all';
  onSelectBranch: (branch: string) => void;
  onToggleExpand: (id: string) => void;
  onOpenProfile: (id: string) => void;
}

interface MobileTreeItemProps {
  member: PublicPerson;
  rootId: string;
  childrenMap: Map<string, PublicPerson[]>;
  depth: number;
  expandedIds: Set<string>;
  selectedId: string | null;
  matchedIds: Set<string>;
  activeBranchFilter: number | 'all';
  activeGenFilter: number | 'all';
  onToggleExpand: (id: string) => void;
  onOpenProfile: (id: string) => void;
}

function MobileTreeItem({
  member,
  rootId,
  childrenMap,
  depth,
  expandedIds,
  selectedId,
  matchedIds,
  activeBranchFilter,
  activeGenFilter,
  onToggleExpand,
  onOpenProfile,
}: MobileTreeItemProps) {
  const { language, t } = useLanguage();
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  const rawChildren = childrenMap.get(member.id) ?? [];
  const visibleChildren =
    member.id === rootId && activeBranchFilter !== 'all'
      ? rawChildren.filter(
          (c) => (c.sibling_order ?? c.branch_index) === activeBranchFilter
        )
      : rawChildren;

  const isExpanded = expandedIds.has(member.id);
  const isSelected = selectedId === member.id;
  const isMatched = matchedIds.has(member.id);
  const isRoot = member.id === rootId;
  const isGenDimmed =
    activeGenFilter !== 'all' && member.generation_number !== activeGenFilter;

  const displayName = getPublicDisplayName(member, language);
  const initials = getPersonInitials(displayName);
  const photoSrc = getApprovedPhotoSrc(member);

  React.useEffect(() => {
    if (isSelected && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isSelected]);

  return (
    <div
      className={cn(
        depth > 0 && 'ml-3 border-l-2 border-brand-border/80 pl-3',
        depth > 0 && isExpanded && 'border-brand-accent/60'
      )}
    >
      <div
        ref={cardRef}
        className={cn(
          'flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-all',
          isRoot && 'border-brand-primary bg-brand-primary text-brand-surface shadow-xs',
          !isRoot &&
            isSelected &&
            'border-brand-accent bg-brand-surface ring-2 ring-brand-accent/30 shadow-xs',
          !isRoot && !isSelected && isMatched && 'border-brand-accent bg-brand-accent/10',
          !isRoot && !isSelected && !isMatched && 'border-brand-border bg-brand-surface',
          isGenDimmed && 'opacity-45'
        )}
      >
        <button
          type="button"
          onClick={() => onOpenProfile(member.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div
            className={cn(
              'flex h-15 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-brand-bg',
              isRoot ? 'border-brand-surface/30' : 'border-brand-border'
            )}
          >
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={displayName}
                loading="lazy"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="font-editorial text-sm font-semibold text-brand-primary">
                {initials}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'truncate text-sm font-semibold leading-snug',
                isRoot ? 'text-brand-surface' : 'text-brand-primary'
              )}
            >
              {displayName}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
                  isRoot
                    ? 'bg-brand-surface/15 text-brand-accent'
                    : 'bg-brand-bg text-brand-muted'
                )}
              >
                {formatGenerationHeader(member.generation_number, language)}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-[11px]',
                  isRoot ? 'text-brand-surface/75' : 'text-brand-muted'
                )}
              >
                <User className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
          </div>
        </button>

        {visibleChildren.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleExpand(member.id)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t.tree.collapseBranch : t.tree.expandBranch}
            className={cn(
              'inline-flex h-10 min-w-12 shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors',
              isRoot
                ? 'border-brand-surface/30 bg-brand-surface/10 text-brand-surface hover:bg-brand-surface/20'
                : isExpanded
                ? 'border-brand-accent bg-brand-accent/15 text-brand-primary'
                : 'border-brand-border bg-brand-bg text-brand-primary hover:border-brand-accent'
            )}
          >
            <span>{formatLocaleNumber(visibleChildren.length, language)}</span>
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {isExpanded && visibleChildren.length > 0 && (
        <div className="mt-2.5 space-y-2.5">
          {visibleChildren.map((child) => (
            <MobileTreeItem
              key={child.id}
              member={child}
              rootId={rootId}
              childrenMap={childrenMap}
              depth={depth + 1}
              expandedIds={expandedIds}
              selectedId={selectedId}
              matchedIds={matchedIds}
              activeBranchFilter={activeBranchFilter}
              activeGenFilter={activeGenFilter}
              onToggleExpand={onToggleExpand}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MobileVerticalTree({
  root,
  childrenMap,
  activeBranchFilter,
  onSelectBranch,
  ...rest
}: MobileVerticalTreeProps) {
  const { language, t } = useLanguage();
  if (!root) return null;

  return (
    <div className="space-y-3 pb-14">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectBranch('all')}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            activeBranchFilter === 'all'
              ? 'border-brand-primary bg-brand-primary text-brand-surface'
              : 'border-brand-border bg-brand-surface text-brand-muted'
          )}
        >
          {t.tree.allBranches}
        </button>
        {BRANCHES.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => onSelectBranch(String(b))}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              activeBranchFilter === b
                ? 'border-brand-primary bg-brand-primary text-brand-surface'
                : 'border-brand-border bg-brand-surface text-brand-muted'
            )}
          >
            {formatSiblingPosition(b, 6, language)}
          </button>
        ))}
      </div>

      <p className="text-[11px] text-brand-muted">{t.tree.mobileHint}</p>

      <MobileTreeItem
        member={root}
        rootId={root.id}
        childrenMap={childrenMap}
        depth={0}
        activeBranchFilter={activeBranchFilter}
        {...rest}
      />
    </div>
  );
}
