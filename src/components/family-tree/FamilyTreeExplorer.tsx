import * as React from 'react';
import {
  ChevronRight,
  GitFork,
  Maximize2,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PUBLIC_ROUTES } from '@/constants/routes';
import {
  DEMO_FAMILY_MEMBERS,
  getDemoAncestryPath,
  getDemoMemberById,
  getMemberBranchIndex,
  getMemberDisplayName,
  ROOT_ANCESTOR_ID,
} from '@/data/demo-family';
import {
  formatGenerationHeader,
  formatLocaleNumber,
  useLanguage,
} from '@/hooks/use-language';
import { LanguageSwitch } from '@/components/navigation/LanguageSwitch';
import { DesktopFlowCanvas } from './DesktopFlowCanvas';
import { MobileVerticalTree } from './MobileVerticalTree';
import { buildTreeGraph } from './tree-layout';

const GENERATIONS = [19, 20, 21, 22, 23, 24, 25, 26] as const;
const BRANCHES = [1, 2, 3, 4, 5, 6] as const;

export function FamilyTreeExplorer() {
  const { language, t } = useLanguage();

  const [selectedId, setSelectedId] = React.useState<string | null>(ROOT_ANCESTOR_ID);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () => new Set([ROOT_ANCESTOR_ID])
  );
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeGenFilter, setActiveGenFilter] = React.useState<number | 'all'>('all');
  const [activeBranchFilter, setActiveBranchFilter] = React.useState<number | 'all'>('all');
  const [focusNodeId, setFocusNodeId] = React.useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = React.useState(0);
  const [fitTrigger, setFitTrigger] = React.useState(0);

  // Restore ?branch= or ?focus= navigation context on mount
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const branchParam = Number(params.get('branch'));
    const focusParam = params.get('focus');

    if (branchParam >= 1 && branchParam <= 6) {
      setActiveBranchFilter(branchParam);
      const branchMember = DEMO_FAMILY_MEMBERS.find(
        (m) => m.generationNo === 20 && m.branchIndex === branchParam
      );
      if (branchMember) {
        setSelectedId(branchMember.id);
        setExpandedIds(new Set([ROOT_ANCESTOR_ID, branchMember.id]));
        setFocusNodeId(branchMember.id);
      }
    }

    if (focusParam && getDemoMemberById(focusParam)) {
      const path = getDemoAncestryPath(focusParam);
      setSelectedId(focusParam);
      setExpandedIds(new Set(path.map((n) => n.id)));
      setFocusNodeId(focusParam);
    }
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMatches = React.useMemo(() => {
    const hasSearch = normalizedQuery.length > 0;
    const hasGen = activeGenFilter !== 'all';
    const hasBranch = activeBranchFilter !== 'all';

    if (!hasSearch && !hasGen && !hasBranch) {
      return [];
    }

    return DEMO_FAMILY_MEMBERS.filter((member) => {
      if (hasGen && member.generationNo !== activeGenFilter) return false;
      if (hasBranch) {
        const branchIdx = getMemberBranchIndex(member.id);
        if (member.id !== ROOT_ANCESTOR_ID && branchIdx !== activeBranchFilter) {
          return false;
        }
      }
      if (hasSearch) {
        const matchesEn = member.fullName.toLowerCase().includes(normalizedQuery);
        const matchesNe = member.fullNameNe?.toLowerCase().includes(normalizedQuery) ?? false;
        return matchesEn || matchesNe;
      }
      return true;
    });
  }, [normalizedQuery, activeGenFilter, activeBranchFilter]);

  const matchedIds = React.useMemo(
    () => new Set(filteredMatches.map((m) => m.id)),
    [filteredMatches]
  );

  const selectedMember = selectedId ? getDemoMemberById(selectedId) ?? null : null;

  const ancestryPath = React.useMemo(
    () => (selectedId ? getDemoAncestryPath(selectedId) : []),
    [selectedId]
  );

  const ancestryIds = React.useMemo(
    () => new Set(ancestryPath.map((n) => n.id)),
    [ancestryPath]
  );

  const handleToggleExpand = React.useCallback((id: string) => {
    setSelectedId(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        const path = getDemoAncestryPath(id);
        for (const ancestor of path) {
          next.add(ancestor.id);
        }
        next.add(id);
      }
      return next;
    });
    setFocusNodeId(id);
    setFocusTrigger((c) => c + 1);
  }, []);

  const handleFocusMember = React.useCallback((id: string) => {
    setSelectedId(id);
    const path = getDemoAncestryPath(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const ancestor of path) {
        next.add(ancestor.id);
      }
      return next;
    });
    setFocusNodeId(id);
    setFocusTrigger((c) => c + 1);
  }, []);

  const handleOpenProfile = React.useCallback((id: string) => {
    window.location.href = PUBLIC_ROUTES.familyMember(id);
  }, []);

  const handleReturnToRoot = React.useCallback(() => {
    setActiveBranchFilter('all');
    setActiveGenFilter('all');
    setSearchQuery('');
    setSelectedId(ROOT_ANCESTOR_ID);
    setExpandedIds(new Set([ROOT_ANCESTOR_ID]));
    setFocusNodeId(null);
    setFitTrigger((c) => c + 1);
  }, []);

  const handleBranchChange = (val: string) => {
    const nextBranch = val === 'all' ? 'all' : Number(val);
    setActiveBranchFilter(nextBranch);
    if (nextBranch === 'all') {
      setFocusNodeId(null);
      setFitTrigger((c) => c + 1);
      return;
    }
    const branchNode = DEMO_FAMILY_MEMBERS.find(
      (m) => m.generationNo === 20 && m.branchIndex === nextBranch
    );
    if (branchNode) {
      setSelectedId(branchNode.id);
      setExpandedIds(new Set([ROOT_ANCESTOR_ID, branchNode.id]));
      setFocusNodeId(branchNode.id);
      setFocusTrigger((c) => c + 1);
    }
  };

  const handleGenerationChange = (val: string) => {
    const nextGen = val === 'all' ? 'all' : Number(val);
    setActiveGenFilter(nextGen);
    if (nextGen !== 'all') {
      const toExpand = new Set<string>([ROOT_ANCESTOR_ID]);
      for (const member of DEMO_FAMILY_MEMBERS) {
        if (member.generationNo < nextGen) {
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
        expandedIds,
        selectedId,
        ancestryIds,
        matchedIds,
        activeBranchFilter,
        activeGenFilter,
        onToggleExpand: handleToggleExpand,
        onOpenProfile: handleOpenProfile,
      }),
    [
      expandedIds,
      selectedId,
      ancestryIds,
      matchedIds,
      activeBranchFilter,
      activeGenFilter,
      handleToggleExpand,
      handleOpenProfile,
    ]
  );

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-brand-bg">
      {/* Minimal Top Control Bar */}
      <header className="z-30 shrink-0 border-b border-brand-border bg-brand-surface">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          {/* Left: Family Name + Selected Member */}
          <div className="flex min-w-0 items-center gap-3">
            <a
              href={PUBLIC_ROUTES.home}
              className="flex items-center gap-2 text-brand-primary no-underline hover:text-brand-accent"
            >
              <GitFork className="h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
              <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
                {t.site.name}
              </span>
            </a>

            {selectedMember && (
              <div className="hidden items-center gap-1.5 rounded-md border border-brand-border bg-brand-bg px-2.5 py-1 text-xs xl:flex">
                <span className="text-brand-muted">{t.tree.selectedLabel}:</span>
                <span className="font-semibold text-brand-primary">
                  {getMemberDisplayName(selectedMember, language)}
                </span>
                <span className="text-[11px] text-brand-muted">
                  · {formatGenerationHeader(selectedMember.generationNo, language)}
                </span>
              </div>
            )}
          </div>

          {/* Right: Search, Generation, Branch, Fit, Language */}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            {/* Search by Name */}
            <div className="relative w-full sm:w-56 md:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.tree.searchPlaceholder}
                aria-label={t.tree.searchPlaceholder}
                className="h-8 w-full rounded-md border border-brand-border bg-brand-bg pl-8 pr-3 text-xs text-brand-text placeholder:text-brand-muted"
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
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-brand-bg"
                          >
                            <span className="font-medium text-brand-primary">
                              {getMemberDisplayName(match, language)}
                            </span>
                            <span className="text-[11px] text-brand-muted">
                              {formatGenerationHeader(match.generationNo, language)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-2 text-xs text-brand-muted">{t.tree.noMatches}</p>
                  )}
                </div>
              )}
            </div>

            {/* Generation Selector */}
            <select
              aria-label={t.tree.allGenerations}
              value={activeGenFilter}
              onChange={(e) => handleGenerationChange(e.target.value)}
              className="h-8 rounded-md border border-brand-border bg-brand-bg px-2.5 text-xs text-brand-text"
            >
              <option value="all">{t.tree.allGenerations}</option>
              {GENERATIONS.map((gen) => (
                <option key={gen} value={gen}>
                  {formatGenerationHeader(gen, language)}
                </option>
              ))}
            </select>

            {/* Branch Focus Selector */}
            <select
              aria-label={t.tree.allBranches}
              value={activeBranchFilter}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="hidden h-8 rounded-md border border-brand-border bg-brand-bg px-2.5 text-xs text-brand-text sm:block"
            >
              <option value="all">{t.tree.allBranches}</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {t.tree.branchPrefix} {formatLocaleNumber(b, language)}
                </option>
              ))}
            </select>

            {/* Reset / Fit to Screen */}
            <button
              type="button"
              onClick={handleReturnToRoot}
              title={t.tree.fitToScreen}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface px-2.5 text-xs font-medium text-brand-primary hover:border-brand-accent"
            >
              <Maximize2 className="hidden h-3.5 w-3.5 md:inline" aria-hidden="true" />
              <RotateCcw className="h-3.5 w-3.5 md:hidden" aria-hidden="true" />
              <span className="hidden lg:inline">{t.tree.fitToScreen}</span>
            </button>

            <LanguageSwitch />
          </div>
        </div>

        {/* Compact Ancestry Breadcrumb Bar */}
        <div className="flex items-center justify-between gap-3 border-t border-brand-border bg-brand-bg/70 px-4 py-1.5 text-xs sm:px-6">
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
                      ? 'shrink-0 font-semibold text-brand-primary'
                      : 'shrink-0 text-brand-muted hover:text-brand-primary hover:underline'
                  }
                >
                  {getMemberDisplayName(node, language)}
                </button>
              </React.Fragment>
            ))}
          </nav>

          <span className="hidden shrink-0 text-[11px] text-brand-muted md:inline">
            {t.site.demoNotice}
          </span>
        </div>
      </header>

      {/* Main Viewport Canvas */}
      <div className="relative flex-1 overflow-hidden">
        {/* Desktop & Tablet: @xyflow/react Full-Screen Portrait Canvas */}
        <div className="hidden h-full w-full md:block">
          <DesktopFlowCanvas
            nodes={nodes}
            edges={edges}
            focusNodeId={focusNodeId}
            focusTrigger={focusTrigger}
            fitTrigger={fitTrigger}
            onReturnToRoot={handleReturnToRoot}
          />
        </div>

        {/* Mobile: Clean Vertical Expandable Portrait Tree */}
        <div className="h-full overflow-y-auto px-3.5 py-3 md:hidden">
          <MobileVerticalTree
            expandedIds={expandedIds}
            selectedId={selectedId}
            matchedIds={matchedIds}
            activeBranchFilter={activeBranchFilter}
            activeGenFilter={activeGenFilter}
            onSelectBranch={handleBranchChange}
            onToggleExpand={handleToggleExpand}
            onOpenProfile={handleOpenProfile}
          />
        </div>
      </div>
    </div>
  );
}
