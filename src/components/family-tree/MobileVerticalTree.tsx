import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  getDemoChildren,
  getDemoMemberById,
  getMemberDisplayName,
  ROOT_ANCESTOR_ID,
  type FamilyMember,
} from '@/data/demo-family';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';

interface MobileVerticalTreeProps {
  expandedIds: Set<string>;
  selectedId: string | null;
  matchedIds: Set<string>;
  activeBranchFilter: number | 'all';
  activeGenFilter: number | 'all';
  onToggleExpand: (id: string) => void;
  onOpenProfile: (id: string) => void;
}

interface MobileTreeItemProps extends MobileVerticalTreeProps {
  member: FamilyMember;
  depth: number;
}

function MobileTreeItem({
  member,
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

  const rawChildren = getDemoChildren(member.id);
  const visibleChildren =
    member.id === ROOT_ANCESTOR_ID && activeBranchFilter !== 'all'
      ? rawChildren.filter((c) => c.branchIndex === activeBranchFilter)
      : rawChildren;

  const isExpanded = expandedIds.has(member.id);
  const isSelected = selectedId === member.id;
  const isMatched = matchedIds.has(member.id);
  const isRoot = member.id === ROOT_ANCESTOR_ID;
  const isGenDimmed =
    activeGenFilter !== 'all' && member.generationNo !== activeGenFilter;

  const displayName = getMemberDisplayName(member, language);
  const photoSrc = member.photo ?? '/images/oldman.png';

  return (
    <div className={cn(depth > 0 && 'ml-3.5 border-l border-brand-border pl-3')}>
      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-lg border p-2.5 transition-colors',
          isRoot && 'border-brand-primary bg-brand-primary text-brand-surface',
          !isRoot && isSelected && 'border-brand-accent bg-brand-surface ring-2 ring-brand-accent/30',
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
          {/* Fixed-aspect portrait thumbnail */}
          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-md border border-brand-border bg-brand-bg">
            <img
              src={photoSrc}
              alt={displayName}
              loading="lazy"
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'truncate text-sm font-semibold',
                isRoot ? 'text-brand-surface' : 'text-brand-primary'
              )}
            >
              {displayName}
            </p>
            <p
              className={cn(
                'mt-0.5 text-xs font-medium',
                isRoot ? 'text-brand-accent' : 'text-brand-muted'
              )}
            >
              {t.tree.generationPrefix} {formatLocaleNumber(member.generationNo, language)}
            </p>
          </div>
        </button>

        {visibleChildren.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleExpand(member.id)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t.tree.collapseBranch : t.tree.expandBranch}
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border',
              isRoot
                ? 'border-brand-surface/30 text-brand-surface'
                : 'border-brand-border bg-brand-bg text-brand-primary'
            )}
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {isExpanded && visibleChildren.length > 0 && (
        <div className="mt-2 space-y-2">
          {visibleChildren.map((child) => (
            <MobileTreeItem
              key={child.id}
              member={child}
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

export function MobileVerticalTree(props: MobileVerticalTreeProps) {
  const root = getDemoMemberById(ROOT_ANCESTOR_ID);
  if (!root) return null;

  return (
    <div className="space-y-2 pb-12">
      <MobileTreeItem member={root} depth={0} {...props} />
    </div>
  );
}
