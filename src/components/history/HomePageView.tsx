import * as React from 'react';
import { isSupabaseConfigured } from '@/lib/config/env';
import { listApprovedPersons } from '@/services/persons.service';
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

  const loadPersons = React.useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      setError(true);
      return;
    }

    setLoading(true);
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
    const gen20 = persons.filter((p) => p.generation_number === 20);
    return BRANCH_INDICES.map((index, pos) => {
      const byIndex = gen20.find((p) => p.branch_index === index);
      const fallbackByOrder =
        byIndex ?? (gen20.every((p) => p.branch_index == null) ? gen20[pos] : undefined);
      return {
        index,
        person: fallbackByOrder ?? null,
      };
    });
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
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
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
