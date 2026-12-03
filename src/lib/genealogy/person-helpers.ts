import type { Language } from '@/hooks/use-language';
import { getPublicPhotoUrl } from '@/services/storage.service';
import type { PublicPerson } from '@/types/genealogy';

export function getPublicDisplayName(
  person: Pick<PublicPerson, 'full_name' | 'full_name_ne'>,
  language: Language
): string {
  if (language === 'ne' && person.full_name_ne?.trim()) {
    return person.full_name_ne.trim();
  }
  return person.full_name;
}

export function getPersonInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? '?').toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function getApprovedPhotoSrc(person: Pick<PublicPerson, 'photo_path'>): string | null {
  const path = person.photo_path?.trim();
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('/')) return path;
  return getPublicPhotoUrl(path);
}

export function buildPersonMap(persons: PublicPerson[]): Map<string, PublicPerson> {
  return new Map(persons.map((p) => [p.id, p]));
}

export function buildChildrenMap(persons: PublicPerson[]): Map<string, PublicPerson[]> {
  const map = new Map<string, PublicPerson[]>();
  for (const person of persons) {
    if (!person.parent_id) continue;
    const existing = map.get(person.parent_id);
    if (existing) {
      existing.push(person);
    } else {
      map.set(person.parent_id, [person]);
    }
  }
  for (const [, list] of map) {
    list.sort((a, b) => {
      const ba = a.branch_index ?? 999;
      const bb = b.branch_index ?? 999;
      if (ba !== bb) return ba - bb;
      return a.full_name.localeCompare(b.full_name);
    });
  }
  return map;
}

export function findRootPerson(persons: PublicPerson[]): PublicPerson | null {
  if (persons.length === 0) return null;
  return (
    persons.find((p) => p.generation_number === 19 && p.parent_id === null) ??
    persons.find((p) => p.parent_id === null) ??
    persons[0] ??
    null
  );
}

export function buildAncestryPath(
  personId: string,
  personMap: Map<string, PublicPerson>
): PublicPerson[] {
  const path: PublicPerson[] = [];
  const visited = new Set<string>();
  let current = personMap.get(personId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = current.parent_id ? personMap.get(current.parent_id) : undefined;
  }
  return path;
}

export function countDescendants(
  personId: string,
  childrenMap: Map<string, PublicPerson[]>
): number {
  let count = 0;
  const queue = [...(childrenMap.get(personId) ?? [])];
  const visited = new Set<string>([personId]);
  while (queue.length > 0) {
    const next = queue.shift()!;
    if (visited.has(next.id)) continue;
    visited.add(next.id);
    count += 1;
    for (const child of childrenMap.get(next.id) ?? []) {
      queue.push(child);
    }
  }
  return count;
}

export function getPersonBranchIndex(
  personId: string,
  personMap: Map<string, PublicPerson>
): number | null {
  const direct = personMap.get(personId);
  if (direct?.branch_index != null) return direct.branch_index;
  const path = buildAncestryPath(personId, personMap);
  for (const node of path) {
    if (node.branch_index != null) return node.branch_index;
  }
  return null;
}
