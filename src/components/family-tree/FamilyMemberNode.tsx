import * as React from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Minus, Plus } from 'lucide-react';
import { formatLocaleNumber, useLanguage } from '@/hooks/use-language';
import {
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import { cn } from '@/lib/utils/cn';
import type { FamilyNodeData } from './tree-layout';

export type FamilyMemberNodeType = Node<FamilyNodeData, 'familyMember'>;

export const FamilyMemberNode = React.memo(function FamilyMemberNode({
  data,
}: NodeProps<FamilyMemberNodeType>) {
  const { language, t } = useLanguage();
  const {
    member,
    childCount,
    isExpanded,
    isSelected,
    isInAncestry,
    isMatched,
    isDimmed,
    isRoot,
    compact = false,
    onToggleExpand,
    onOpenProfile,
  } = data;

  const displayName = getPublicDisplayName(member, language);
  const initials = getPersonInitials(displayName);
  const photoSrc = getApprovedPhotoSrc(member);

  return (
    <div
      onClick={() => onOpenProfile(member.id)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (childCount > 0) {
          onToggleExpand(member.id);
        }
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenProfile(member.id);
        }
      }}
      className={cn(
        'group relative flex cursor-pointer touch-manipulation flex-col rounded-lg border bg-brand-surface transition-all select-none',
        compact ? 'h-[176px] w-[128px]' : 'h-[248px] w-[176px]',
        isRoot
          ? 'border-brand-primary ring-1 ring-brand-accent/40 shadow-sm'
          : 'border-brand-border hover:border-brand-accent hover:shadow-xs',
        !isRoot && isSelected && 'border-brand-accent ring-2 ring-brand-accent/40 shadow-xs',
        !isRoot && !isSelected && isMatched && 'border-brand-accent ring-2 ring-brand-accent/30',
        !isRoot && !isSelected && !isMatched && isInAncestry && 'border-brand-primary/50',
        isDimmed && 'opacity-40'
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />

      {/* Fixed-Aspect Portrait Photograph or Neutral Typographic Initials */}
      <div
        className={cn(
          'relative w-full shrink-0 overflow-hidden rounded-t-[7px] bg-brand-bg',
          compact ? 'h-[112px]' : 'h-[164px]'
        )}
      >
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={displayName}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-brand-bg text-brand-primary">
            <span
              className={cn(
                'font-editorial font-semibold tracking-tight',
                compact ? 'text-2xl' : 'text-3xl'
              )}
            >
              {initials}
            </span>
          </div>
        )}
      </div>

      {/* Name & Natural Generation Number */}
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-b-[7px] border-t text-center',
          compact ? 'h-[62px] px-1.5 py-1' : 'h-[82px] px-2.5 py-2',
          isRoot
            ? 'border-brand-primary bg-brand-primary text-brand-surface'
            : 'border-brand-border bg-brand-surface text-brand-text'
        )}
      >
        <p
          title={displayName}
          className={cn(
            'line-clamp-2 font-semibold leading-snug',
            compact ? 'text-xs leading-tight' : 'text-[13px]',
            isRoot ? 'text-brand-surface' : 'text-brand-primary'
          )}
        >
          {displayName}
        </p>

        <p
          className={cn(
            'font-medium',
            compact ? 'mt-0.5 text-xs' : 'mt-1 text-xs',
            isRoot ? 'text-brand-accent' : 'text-brand-muted'
          )}
        >
          {t.tree.generationPrefix} {formatLocaleNumber(member.generation_number, language)}
        </p>
      </div>

      {/* Dedicated Expand / Collapse Descendants Control */}
      {childCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(member.id);
          }}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? t.tree.collapseBranch : t.tree.expandBranch}
          className={cn(
            'nodrag absolute top-1/2 z-10 inline-flex -translate-y-1/2 items-center justify-center rounded-full border shadow-2xs transition-colors',
            compact ? '-right-4 h-10 w-10' : '-right-3 h-7 w-7',
            isRoot
              ? 'border-brand-accent bg-brand-primary text-brand-surface hover:bg-brand-accent'
              : 'border-brand-border bg-brand-surface text-brand-primary hover:border-brand-accent hover:text-brand-accent'
          )}
        >
          {isExpanded ? (
            <Minus className={compact ? 'h-4 w-4' : 'h-3 w-3'} aria-hidden="true" />
          ) : (
            <Plus className={compact ? 'h-4 w-4' : 'h-3 w-3'} aria-hidden="true" />
          )}
        </button>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />
    </div>
  );
});
