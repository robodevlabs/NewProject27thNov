import type { Language } from '@/hooks/use-language';
import { formatLocaleNumber } from '@/hooks/use-language';
import type { PublicPerson } from '@/types/genealogy';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const;

export function getPublicMemberName(
  person: Pick<PublicPerson, 'full_name' | 'full_name_ne'>,
  language: Language
): string {
  if (language === 'ne' && person.full_name_ne?.trim()) {
    return person.full_name_ne.trim();
  }
  return person.full_name;
}

export function getBranchLabelNumeral(index: number, language: Language): string {
  if (language === 'ne') {
    return formatLocaleNumber(index, 'ne');
  }
  return ROMAN_NUMERALS[index - 1] ?? String(index);
}

/**
 * Counts approved descendants under a given ancestor ID using parent_id links.
 */
export function countApprovedDescendants(
  rootPersonId: string,
  allPersons: PublicPerson[]
): number {
  const childrenByParent = new Map<string, string[]>();
  for (const p of allPersons) {
    if (!p.parent_id) continue;
    const list = childrenByParent.get(p.parent_id);
    if (list) list.push(p.id);
    else childrenByParent.set(p.parent_id, [p.id]);
  }

  let count = 0;
  const queue = [...(childrenByParent.get(rootPersonId) ?? [])];
  const visited = new Set<string>([rootPersonId]);

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    count += 1;
    const kids = childrenByParent.get(id);
    if (kids) {
      for (const kid of kids) queue.push(kid);
    }
  }

  return count;
}
