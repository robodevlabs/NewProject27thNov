import * as React from 'react';
import { navigate } from 'astro:transitions/client';
import {
  ChevronRight,
  GitFork,
  Maximize2,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  formatGenerationHeader,
  formatSiblingPosition,
  useLanguage,
} from '@/hooks/use-language';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import {
  listApprovedPersons,
  peekApprovedPersons,
} from '@/services/persons.service';
import {
  buildAncestryPath,
  buildChildrenMap,
  buildPersonMap,
  findRootPerson,
  getPersonBranchIndex,
  getPublicDisplayName,
} from '@/lib/genealogy/person-helpers';
import type { PublicPerson } from '@/types/genealogy';
import { DesktopFlowCanvas } from './DesktopFlowCanvas';
import { buildTreeGraph } from './tree-layout';
import { cn } from '@/lib/utils/cn';

const BRANCHES = [1, 2, 3, 4, 5, 6] as const;

interface FamilyTreeExplorerProps {
  embedded?: boolean;
  personsOverride?: PublicPerson[];
}

export function FamilyTreeExplorer({
  embedded = false,
  personsOverride,
}: FamilyTreeExplorerProps) {
  const { language, t } = useLanguage();

  const [persons, setPersons] = React.useState<PublicPerson[]>(personsOverride ?? []);
  const [loading, setLoading] = React.useState(personsOverride === undefined);
  const [loadError, setLoadError] = React.useState(false);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeGenFilter, setActiveGenFilter] = React.useState<number | 'all'>('all');
  const [activeBranchFilter, setActiveBranchFilter] = React.useState<number | 'all'>('all');
  const [focusNodeId, setFocusNodeId] = React.useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = React.useState(0);
  const [fitTrigger, setFitTrigger] = React.useState(0);
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Repeat visits can render the cached tree before the first frame.
  useIsomorphicLayoutEffect(() => {
    if (personsOverride !== undefined) return;
    const cached = peekApprovedPersons();
    if (cached) {
      setPersons(cached);
      setLoading(false);
    }
  }, [personsOverride]);

  React.useEffect(() => {
    if (personsOverride !== undefined) {
      setPersons(personsOverride);
      setLoading(false);
      return;
    }
    let mounted = true;
    if (!peekApprovedPersons()) setLoading(true);
    setLoadError(false);
    listApprovedPersons()
      .then((list) => {
        if (!mounted) return;
        setPersons(list);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [personsOverride]);

  const personMap = React.useMemo(() => buildPersonMap(persons), [persons]);
  const childrenMap = React.useMemo(() => buildChildrenMap(persons), [persons]);
  const rootPerson = React.useMemo(() => findRootPerson(persons), [persons]);

  const availableGenerations = React.useMemo(() => {
    const gens = Array.from(new Set(persons.map((p) => p.generation_number)));
    gens.sort((a, b) => a - b);
    return gens;
  }, [persons]);

  // Initialize root & ?branch= / ?focus= navigation context once persons load
  React.useEffect(() => {
    if (!rootPerson) return;

    const params = new URLSearchParams(window.location.search);
    const branchParam = Number(params.get('branch'));
    const focusParam = params.get('focus');

    if (focusParam && personMap.has(focusParam)) {
      const path = buildAncestryPath(focusParam, personMap);
      setSelectedId(focusParam);
      setExpandedIds(new Set(path.map((n) => n.id)));
      setFocusNodeId(focusParam);
      setFocusTrigger((c) => c + 1);
      return;
    }

    if (branchParam >= 1 && branchParam <= 6) {
      setActiveBranchFilter(branchParam);
      const branchMember =
        persons.find(
          (m) => m.generation_number === 20 && (m.sibling_order ?? m.branch_index) === branchParam
        ) ?? null;
      if (branchMember) {
        setSelectedId(branchMember.id);
        setExpandedIds(new Set([rootPerson.id, branchMember.id]));
        setFocusNodeId(branchMember.id);
        setFocusTrigger((c) => c + 1);
        return;
      }
    }

    setSelectedId((prev) => prev ?? rootPerson.id);
    setExpandedIds((prev) => (prev.size === 0 ? new Set([rootPerson.id]) : prev));
  }, [rootPerson, personMap, persons]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMatches = React.useMemo(() => {
    const hasSearch = normalizedQuery.length > 0;
    const hasGen = activeGenFilter !== 'all';
    const hasBranch = activeBranchFilter !== 'all';

    if (!hasSearch && !hasGen && !hasBranch) {
      return [];
    }

    return persons.filter((member) => {
      if (hasGen && member.generation_number !== activeGenFilter) return false;
      if (hasBranch) {
        const branchIdx = getPersonBranchIndex(member.id, personMap);
        if (member.id !== rootPerson?.id && branchIdx !== activeBranchFilter) {
          return false;
        }
      }
      if (hasSearch) {
        const matchesEn = member.full_name.toLowerCase().includes(normalizedQuery);
        const matchesNe = member.full_name_ne?.toLowerCase().includes(normalizedQuery) ?? false;
        return matchesEn || matchesNe;
      }
      return true;
    });
  }, [persons, personMap, rootPerson, normalizedQuery, activeGenFilter, activeBranchFilter]);

  const matchedIds = React.useMemo(
    () => new Set(filteredMatches.map((m) => m.id)),
    [filteredMatches]
  );

  const selectedMember = selectedId ? personMap.get(selectedId) ?? null : null;

  const ancestryPath = React.useMemo(
    () => (selectedId ? buildAncestryPath(selectedId, personMap) : []),
    [selectedId, personMap]
  );

  const ancestryIds = React.useMemo(
    () => new Set(ancestryPath.map((n) => n.id)),
    [ancestryPath]
  );

  const handleToggleExpand = React.useCallback(
    (id: string) => {
      setSelectedId(id);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          const path = buildAncestryPath(id, personMap);
          for (const ancestor of path) {
            next.add(ancestor.id);
          }
          next.add(id);
        }
        return next;
      });
      setFocusNodeId(id);
      setFocusTrigger((c) => c + 1);
    },
    [personMap]
  );

  const handleFocusMember = React.useCallback(
    (id: string) => {
      setSelectedId(id);
      const path = buildAncestryPath(id, personMap);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const ancestor of path) {
          next.add(ancestor.id);
        }
        return next;
      });
      setFocusNodeId(id);
      setFocusTrigger((c) => c + 1);
    },
    [personMap]
  );

  const handleOpenProfile = React.useCallback((id: string) => {
    const href = PUBLIC_ROUTES.familyMember(id);
    void navigate(href).catch(() => {
      window.location.href = href;
    });
  }, []);

  const handleReturnToRoot = React.useCallback(() => {
    setActiveBranchFilter('all');
    setActiveGenFilter('all');
    setSearchQuery('');
    if (rootPerson) {
      setSelectedId(rootPerson.id);
      setExpandedIds(new Set([rootPerson.id]));
    }
    setFocusNodeId(null);
    setFitTrigger((c) => c + 1);
  }, [rootPerson]);

  const handleBranchChange = (val: string) => {
    const nextBranch = val === 'all' ? 'all' : Number(val);
    setActiveBranchFilter(nextBranch);
    if (nextBranch === 'all') {
      setFocusNodeId(null);
      setFitTrigger((c) => c + 1);
      return;
    }
    const branchNode = persons.find(
      (m) => m.generation_number === 20 && (m.sibling_order ?? m.branch_index) === nextBranch
    );
    if (branchNode && rootPerson) {
      setSelectedId(branchNode.id);
      setExpandedIds(new Set([rootPerson.id, branchNode.id]));
      setFocusNodeId(branchNode.id);
      setFocusTrigger((c) => c + 1);
    }
  };

  const handleGenerationChange = (val: string) => {
    const nextGen = val === 'all' ? 'all' : Number(val);
    setActiveGenFilter(nextGen);
    if (nextGen !== 'all' && rootPerson) {
      const toExpand = new Set<string>([rootPerson.id]);
      for (const member of persons) {
        if (member.generation_number < nextGen) {
          toExpand.add(member.id);
        }
      }
      setExpandedIds(toExpand);
      setFocusNodeId(null);
      setFitTrigger((c) => c + 1);
    }
  };

  const { nodes, edges } = React.useMemo(
    () =>
      buildTreeGraph({
        root: rootPerson,
        childrenMap,
        expandedIds,
        selectedId,
        ancestryIds,
        matchedIds,
        activeBranchFilter,
        activeGenFilter,
        compact: isMobile,
        onToggleExpand: handleToggleExpand,
        onOpenProfile: handleOpenProfile,
      }),
    [
      rootPerson,
      childrenMap,
      expandedIds,
      selectedId,
      ancestryIds,
      matchedIds,
      activeBranchFilter,
      activeGenFilter,
      isMobile,
      handleToggleExpand,
      handleOpenProfile,
    ]
  );

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden bg-brand-bg',
        embedded
          ? 'h-[500px] w-full rounded-xl border border-brand-border sm:h-[640px]'
          : 'h-[calc(100dvh-7rem)] w-full md:h-[calc(100vh-4rem)]'
      )}
    >
      {/* Top Control Bar */}
      <header className="z-30 shrink-0 border-b border-brand-border bg-brand-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:gap-2.5 sm:px-6 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {!embedded && (
              <a
                href={PUBLIC_ROUTES.home}
                className="hidden items-center gap-2 text-brand-primary no-underline hover:text-brand-accent sm:flex"
              >
                <GitFork className="h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
                <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
                  {t.site.name}
                </span>
              </a>
            )}

            {selectedMember && (
              <div className="hidden items-center gap-1.5 rounded-md border border-brand-border bg-brand-bg px-2.5 py-1 text-xs xl:flex">
                <span className="text-brand-muted">{t.tree.selectedLabel}:</span>
                <span className="font-semibold text-brand-primary">
                  {getPublicDisplayName(selectedMember, language)}
                </span>
                <span className="text-xs text-brand-muted">
                  · {formatGenerationHeader(selectedMember.generation_number, language)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            {/* Search by Name */}
            <div className="relative w-full sm:w-56 md:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.tree.searchPlaceholder}
                aria-label={t.tree.searchPlaceholder}
                className="h-11 w-full rounded-md border border-brand-border bg-brand-bg pl-9 pr-3 text-base text-brand-text placeholder:text-brand-muted sm:h-9 sm:text-xs"
              />

              {normalizedQuery.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-md border border-brand-border bg-brand-surface shadow-sm">
                  {filteredMatches.length > 0 ? (
                    <ul className="divide-y divide-brand-border">
                      {filteredMatches.slice(0, 10).map((match) => (
                        <li key={match.id}>
                          <button
                            type="button"
                            onClick={() => {
                              handleFocusMember(match.id);
                              setSearchQuery('');
                            }}
                            className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-brand-bg"
                          >
                            <span className="font-medium text-brand-primary">
                              {getPublicDisplayName(match, language)}
                            </span>
                            <span className="shrink-0 text-xs text-brand-muted">
                              {formatGenerationHeader(match.generation_number, language)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-2.5 text-sm text-brand-muted">{t.tree.noMatches}</p>
                  )}
                </div>
              )}
            </div>

            {availableGenerations.length > 0 && (
              <select
                aria-label={t.tree.allGenerations}
                value={activeGenFilter}
                onChange={(e) => handleGenerationChange(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-md border border-brand-border bg-brand-bg px-2.5 text-sm text-brand-text sm:h-9 sm:flex-none sm:text-xs"
              >
                <option value="all">{t.tree.allGenerations}</option>
                {availableGenerations.map((gen) => (
                  <option key={gen} value={gen}>
                    {formatGenerationHeader(gen, language)}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label={t.tree.allBranches}
              value={activeBranchFilter}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-md border border-brand-border bg-brand-bg px-2.5 text-sm text-brand-text sm:h-9 sm:flex-none sm:text-xs"
            >
              <option value="all">{t.tree.allBranches}</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {formatSiblingPosition(b, 6, language)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleReturnToRoot}
              aria-label={t.tree.fitToScreen}
              title={t.tree.fitToScreen}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-primary hover:border-brand-accent sm:h-9 sm:text-xs"
            >
              <Maximize2 className="hidden h-3.5 w-3.5 md:inline" aria-hidden="true" />
              <RotateCcw className="h-4 w-4 md:hidden" aria-hidden="true" />
              <span className="hidden lg:inline">{t.tree.fitToScreen}</span>
            </button>
          </div>
        </div>

        {/* Ancestry Breadcrumb Bar */}
        {ancestryPath.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-brand-border bg-brand-bg/70 px-3 py-1.5 text-xs sm:px-6">
            <nav
              aria-label={t.tree.ancestryBreadcrumb}
              className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap"
            >
              <span className="mr-1 shrink-0 font-semibold text-brand-accent">
                {t.tree.ancestryBreadcrumb}:
              </span>
              {ancestryPath.map((node, index) => (
                <React.Fragment key={node.id}>
                  {index > 0 && (
                    <ChevronRight className="h-3 w-3 shrink-0 text-brand-muted" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    onClick={() => handleFocusMember(node.id)}
                    className={
                      node.id === selectedId
                        ? 'inline-flex min-h-9 shrink-0 items-center font-semibold text-brand-primary'
                        : 'inline-flex min-h-9 shrink-0 items-center text-brand-muted hover:text-brand-primary hover:underline'
                    }
                  >
                    {getPublicDisplayName(node, language)}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Viewport Canvas */}
      <div className="relative flex-1 overflow-hidden">
        {loading ? (
          <div
            role="status"
            aria-busy="true"
            className="flex h-full items-center justify-center overflow-hidden bg-brand-bg p-6"
          >
            <div className="flex w-full max-w-2xl flex-col items-center gap-4">
              <div className="skeleton-shimmer h-20 w-40 rounded-lg sm:h-24 sm:w-48" />
              <div className="h-6 w-px bg-brand-border" aria-hidden="true" />
              <div className="flex w-full items-start justify-center gap-3 sm:gap-6">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="skeleton-shimmer h-20 w-28 rounded-lg sm:h-24 sm:w-36"
                  />
                ))}
              </div>
              <span className="sr-only">{t.admin.loadingData}</span>
            </div>
          </div>
        ) : loadError ? (
          <div className="flex h-full items-center justify-center p-8 text-center text-sm text-brand-muted">
            {t.home.branchesLoadError}
          </div>
        ) : !rootPerson ? (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <GitFork className="h-8 w-8 text-brand-accent" aria-hidden="true" />
            <p className="mt-3 max-w-md text-sm text-brand-muted">
              {t.home.branchesEmptyNotice}
            </p>
          </div>
        ) : (
          <div className="h-full w-full">
            <DesktopFlowCanvas
              nodes={nodes}
              edges={edges}
              focusNodeId={focusNodeId}
              focusTrigger={focusTrigger}
              fitTrigger={fitTrigger}
              compact={isMobile}
              onReturnToRoot={handleReturnToRoot}
            />
          </div>
        )}
      </div>
    </div>
  );
}
