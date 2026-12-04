import * as React from 'react';
import { ChevronDown, ChevronRight, Plus, Search } from 'lucide-react';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import {
  buildAncestryPath,
  buildChildrenMap,
  buildPersonMap,
  getApprovedPhotoSrc,
  getPersonInitials,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';
import { cn } from '@/lib/utils/cn';

interface EditableAdminTreeProps {
  persons: PublicPerson[];
  loading: boolean;
  activeParentId: string;
  editingPersonId: string | null;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSelectAddChild: (person: PublicPerson) => void;
  onSelectEdit: (person: PublicPerson) => void;
}

interface TreeNodeRowProps {
  person: PublicPerson;
  depth: number;
  siblingCount: number;
  childrenMap: Map<string, PublicPerson[]>;
  expandedIds: Set<string>;
  matchedIds: Set<string>;
  activeParentId: string;
  editingPersonId: string | null;
  onToggleExpand: (id: string) => void;
  onSelectAddChild: (person: PublicPerson) => void;
  onSelectEdit: (person: PublicPerson) => void;
}

function TreeNodeRow({
  person,
  depth,
  siblingCount,
  childrenMap,
  expandedIds,
  matchedIds,
  activeParentId,
  editingPersonId,
  onToggleExpand,
  onSelectAddChild,
  onSelectEdit,
}: TreeNodeRowProps) {
  const { language, t } = useLanguage();
  const c = t.admin.members.create;

  const children = childrenMap.get(person.id) ?? [];
  const isExpanded = expandedIds.has(person.id);
  const isParentTarget = activeParentId === person.id && !editingPersonId;
  const isEditing = editingPersonId === person.id;
  const isMatched = matchedIds.has(person.id);

  const displayName = getPublicDisplayName(person, language);
  const photoSrc = getApprovedPhotoSrc(person);

  return (
    <div className={cn(depth > 0 && 'ml-3 border-l border-brand-border pl-2.5 sm:ml-4 sm:pl-3')}>
      <div
        className={cn(
          'flex items-center justify-between gap-2 rounded-lg border p-2 transition-colors',
          isEditing && 'border-brand-accent bg-brand-accent/10 ring-1 ring-brand-accent',
          !isEditing && isParentTarget && 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary',
          !isEditing && !isParentTarget && isMatched && 'border-brand-accent/70 bg-brand-accent/5',
          !isEditing && !isParentTarget && !isMatched && 'border-brand-border bg-brand-surface hover:border-brand-accent/60'
        )}
      >
        {/* Expand chevron */}
        {children.length > 0 ? (
          <button
            type="button"
            onClick={() => onToggleExpand(person.id)}
            aria-expanded={isExpanded}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-brand-primary hover:bg-brand-bg sm:h-8 sm:w-7"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className="inline-block w-11 shrink-0 sm:w-7" aria-hidden="true" />
        )}

        {/* Clickable card body -> Edit */}
        <button
          type="button"
          onClick={() => onSelectEdit(person)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-brand-border bg-brand-bg">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={displayName}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="font-editorial text-xs font-semibold text-brand-primary">
                {getPersonInitials(displayName)}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-brand-primary">
              {displayName}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-brand-muted">
              <span>{formatGenerationHeader(person.generation_number, language)}</span>
              {person.sibling_order != null && siblingCount >= 2 && (
                <span className="rounded bg-brand-bg px-1.5 py-0.2 font-medium text-brand-primary">
                  {formatSiblingPosition(person.sibling_order, siblingCount, language)}
                </span>
              )}
              {person.bansha_number && (
                <span className="font-mono text-brand-primary">· {person.bansha_number}</span>
              )}
              {children.length > 0 && (
                <span>· {formatLocaleNumber(children.length, language)}</span>
              )}
            </div>
          </div>
        </button>

        {/* Quick + Child action */}
        <button
          type="button"
          onClick={() => onSelectAddChild(person)}
          title={c.addChildUnderBtn}
          aria-label={c.addChildUnderBtn}
          className={cn(
            'inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1 rounded-md border text-sm font-semibold transition-colors sm:h-8 sm:w-auto sm:px-2.5 sm:text-xs',
            isParentTarget
              ? 'border-brand-primary bg-brand-primary text-brand-surface'
              : 'border-brand-border bg-brand-bg text-brand-primary hover:border-brand-accent'
          )}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{c.addChildBtn.replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      {isExpanded && children.length > 0 && (
        <div className="mt-1.5 space-y-1.5">
          {children.map((child) => (
            <TreeNodeRow
              key={child.id}
              person={child}
              depth={depth + 1}
              siblingCount={children.length}
              childrenMap={childrenMap}
              expandedIds={expandedIds}
              matchedIds={matchedIds}
              activeParentId={activeParentId}
              editingPersonId={editingPersonId}
              onToggleExpand={onToggleExpand}
              onSelectAddChild={onSelectAddChild}
              onSelectEdit={onSelectEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function EditableAdminTree({
  persons,
  loading,
  activeParentId,
  editingPersonId,
  expandedIds,
  onToggleExpand,
  onExpandAll,
  onCollapseAll,
  onSelectAddChild,
  onSelectEdit,
}: EditableAdminTreeProps) {
  const { t } = useLanguage();
  const c = t.admin.members.create;
  const [query, setQuery] = React.useState('');

  const personMap = React.useMemo(() => buildPersonMap(persons), [persons]);
  const childrenMap = React.useMemo(() => buildChildrenMap(persons), [persons]);

  const roots = React.useMemo(() => {
    const topLevel = persons.filter((p) => !p.parent_id || !personMap.has(p.parent_id));
    return topLevel.sort((a, b) => a.generation_number - b.generation_number);
  }, [persons, personMap]);

  const { matchedIds, effectiveExpandedIds } = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { matchedIds: new Set<string>(), effectiveExpandedIds: expandedIds };
    }
    const matches = new Set<string>();
    const autoExpand = new Set<string>(expandedIds);
    for (const p of persons) {
      if (
        p.full_name.toLowerCase().includes(q) ||
        (p.full_name_ne?.toLowerCase().includes(q) ?? false) ||
        (p.bansha_number?.toLowerCase().includes(q) ?? false)
      ) {
        matches.add(p.id);
        const path = buildAncestryPath(p.id, personMap);
        for (const anc of path) {
          autoExpand.add(anc.id);
        }
      }
    }
    return { matchedIds: matches, effectiveExpandedIds: autoExpand };
  }, [query, persons, personMap, expandedIds]);

  return (
    <section className="rounded-lg border border-brand-border bg-brand-surface p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
          {c.treePanelTitle}
        </h2>

        {persons.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExpandAll}
              className="inline-flex min-h-11 items-center rounded border border-brand-border bg-brand-bg px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:min-h-0 sm:px-2 sm:py-1 sm:text-xs"
            >
              {c.expandAllBtn}
            </button>
            <button
              type="button"
              onClick={onCollapseAll}
              className="inline-flex min-h-11 items-center rounded border border-brand-border bg-brand-bg px-3 text-sm font-medium text-brand-muted hover:border-brand-accent hover:text-brand-primary sm:min-h-0 sm:px-2 sm:py-1 sm:text-xs"
            >
              {c.collapseAllBtn}
            </button>
          </div>
        )}
      </div>

      {persons.length > 0 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.treeSearchPlaceholder}
            className="h-11 w-full rounded-md border border-brand-border bg-brand-bg pl-9 pr-3 text-base sm:h-9 sm:text-sm"
          />
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          <div className="skeleton-shimmer h-12 rounded-lg" />
          <div className="skeleton-shimmer ml-5 h-12 rounded-lg" />
          <div className="skeleton-shimmer ml-5 h-12 rounded-lg" />
        </div>
      ) : roots.length === 0 ? (
        <div className="rounded-lg border border-dashed border-brand-border bg-brand-bg p-6 text-center text-sm text-brand-muted">
          {c.treeEmptyNote}
        </div>
      ) : (
        <div className="max-h-[60dvh] space-y-1.5 overflow-y-auto pr-1 sm:max-h-[420px] lg:max-h-[640px]">
          {roots.map((root) => (
            <TreeNodeRow
              key={root.id}
              person={root}
              depth={0}
              siblingCount={roots.length}
              childrenMap={childrenMap}
              expandedIds={effectiveExpandedIds}
              matchedIds={matchedIds}
              activeParentId={activeParentId}
              editingPersonId={editingPersonId}
              onToggleExpand={onToggleExpand}
              onSelectAddChild={onSelectAddChild}
              onSelectEdit={onSelectEdit}
            />
          ))}
        </div>
      )}
    </section>
  );
}
