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
        'group relative flex h-[248px] w-[176px] cursor-pointer flex-col rounded-lg border bg-brand-surface transition-all select-none',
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
      <div className="relative h-[164px] w-full shrink-0 overflow-hidden rounded-t-[7px] bg-brand-bg">
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={displayName}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-brand-bg text-brand-primary">
            <span className="font-editorial text-3xl font-semibold tracking-tight">
              {initials}
            </span>
          </div>
        )}
      </div>

      {/* Name & Natural Generation Number */}
      <div
        className={cn(
          'flex h-[82px] flex-col items-center justify-center rounded-b-[7px] border-t px-2.5 py-2 text-center',
          isRoot
            ? 'border-brand-primary bg-brand-primary text-brand-surface'
            : 'border-brand-border bg-brand-surface text-brand-text'
        )}
      >
        <p
          title={displayName}
          className={cn(
            'line-clamp-2 text-[13px] font-semibold leading-snug',
            isRoot ? 'text-brand-surface' : 'text-brand-primary'
          )}
        >
          {displayName}
        </p>

        <p
          className={cn(
            'mt-1 text-[11px] font-medium',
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
            'nodrag absolute -right-3 top-1/2 z-10 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border shadow-2xs transition-colors',
            isRoot
              ? 'border-brand-accent bg-brand-primary text-brand-surface hover:bg-brand-accent'
              : 'border-brand-border bg-brand-surface text-brand-primary hover:border-brand-accent hover:text-brand-accent'
          )}
        >
          {isExpanded ? (
            <Minus className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Plus className="h-3 w-3" aria-hidden="true" />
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
