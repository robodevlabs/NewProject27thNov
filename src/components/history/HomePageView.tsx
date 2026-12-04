import * as React from 'react';
import { isSupabaseConfigured } from '@/lib/config/env';
import { useIsomorphicLayoutEffect } from '@/hooks/use-isomorphic-layout-effect';
import {
  listApprovedPersons,
  peekApprovedPersons,
} from '@/services/persons.service';
import type { PublicPerson } from '@/types/genealogy';
import { ArchivalLineageHero } from '@/components/home/ArchivalLineageHero';
import { FoundingAncestorSection } from '@/components/home/FoundingAncestorSection';
import { AncestralBranchesDirectory } from '@/components/home/AncestralBranchesDirectory';
import { ContributePageView } from '@/components/registration/ContributePageView';

const BRANCH_INDICES = [1, 2, 3, 4, 5, 6] as const;

export function HomePageView() {
  const [persons, setPersons] = React.useState<PublicPerson[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  // Repeat visits can paint the cached public records before the first frame.
  useIsomorphicLayoutEffect(() => {
    const cached = peekApprovedPersons();
    if (cached) {
      setPersons(cached);
      setLoading(false);
    }
  }, []);

  const loadPersons = React.useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      setError(true);
      return;
    }

    // Keep existing content visible while silently refreshing stale data.
    if (!peekApprovedPersons()) setLoading(true);
    setError(false);
    try {
      const approved = await listApprovedPersons();
      setPersons(approved);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadPersons();
  }, [loadPersons]);

  const sirapati = React.useMemo(
    () =>
      persons.find((p) => p.generation_number === 19 && p.parent_id === null) ??
      persons.find((p) => p.generation_number === 19) ??
      null,
    [persons]
  );

  const branches = React.useMemo(() => {
    const gen20 = persons
      .filter((p) => p.generation_number === 20)
      .sort((a, b) => {
        const sa = a.sibling_order ?? Number.MAX_SAFE_INTEGER;
        const sb = b.sibling_order ?? Number.MAX_SAFE_INTEGER;
        if (sa !== sb) return sa - sb;
        return a.full_name.localeCompare(b.full_name);
      });

    // Track which person IDs have already been assigned to a branch
    // so the same member is never shown under two different branches.
    const assignedIds = new Set<string>();
    const branchMap = new Map<number, PublicPerson | null>();

    // Pass 1: exact sibling_order matches (1–6), or branch_index if sibling_order unset
    for (const index of BRANCH_INDICES) {
      const person =
        gen20.find((p) => p.sibling_order === index && !assignedIds.has(p.id)) ??
        gen20.find((p) => p.sibling_order == null && p.branch_index === index && !assignedIds.has(p.id));
      if (person) {
        branchMap.set(index, person);
        assignedIds.add(person.id);
      }
    }

    // Pass 2: fill any remaining unmatched branches with unassigned
    // gen-20 members in order, so all six branches show when records exist
    // even if branch_index isn't set on every row.
    const unassigned = gen20.filter((p) => !assignedIds.has(p.id));
    let unassignedIdx = 0;
    for (const index of BRANCH_INDICES) {
      if (!branchMap.has(index) && unassignedIdx < unassigned.length) {
        branchMap.set(index, unassigned[unassignedIdx++]!);
      }
    }

    return BRANCH_INDICES.map((index) => ({
      index,
      person: branchMap.get(index) ?? null,
    }));
  }, [persons]);

  return (
    <div>
      <ArchivalLineageHero
        sirapati={sirapati}
        branches={branches}
        loading={loading}
      />

      {/* Elder-Friendly Direct Registration Form */}
      <section
        id="register-family"
        className="border-b border-brand-border bg-brand-surface"
      >
        <div className="mx-auto max-w-6xl px-3.5 py-8 sm:px-6 sm:py-14 lg:px-8">
          <ContributePageView embedded personsOverride={persons} />
        </div>
      </section>

      <AncestralBranchesDirectory
        branches={branches}
        allPersons={persons}
        loading={loading}
        error={error}
        onRetry={loadPersons}
      />

      <FoundingAncestorSection sirapati={sirapati} />
    </div>
  );
}
