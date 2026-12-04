import { getSupabaseClient } from '@/lib/supabase/client';
import type { PersonPrivateDetails, PublicPerson } from '@/types/genealogy';

/**
 * Service for approved public genealogy records and restricted private details.
 * UI components must use these functions rather than querying Supabase directly.
 */

// Approved persons are public, read-only data that changes only when an
// administrator approves or edits a record. A short in-memory cache keeps
// navigation between the home, history, tree, and profile pages instant while
// still picking up moderation changes quickly. Private details are never
// cached here.
const APPROVED_PERSONS_TTL_MS = 2 * 60 * 1000;

interface ApprovedPersonsCacheEntry {
  data: PublicPerson[];
  expiresAt: number;
}

let approvedPersonsCache: ApprovedPersonsCacheEntry | null = null;
let approvedPersonsRequest: Promise<PublicPerson[]> | null = null;
let approvedPersonsVersion = 0;

/** Returns cached approved persons without triggering a request, if fresh. */
export function peekApprovedPersons(): PublicPerson[] | null {
  if (!approvedPersonsCache) return null;
  if (Date.now() >= approvedPersonsCache.expiresAt) {
    approvedPersonsCache = null;
    return null;
  }
  return approvedPersonsCache.data;
}

/** Clears public data after an admin mutation or an explicit refresh. */
export function invalidateApprovedPersons(): void {
  approvedPersonsVersion += 1;
  approvedPersonsCache = null;
  approvedPersonsRequest = null;
}

export async function listApprovedPersons(): Promise<PublicPerson[]> {
  const cached = peekApprovedPersons();
  if (cached) return cached;

  // Share one request across islands that mount at the same time.
  if (approvedPersonsRequest) return approvedPersonsRequest;

  const requestVersion = approvedPersonsVersion;
  const request = (async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('persons')
      .select('*')
      .eq('approval_status', 'approved')
      .order('generation_number', { ascending: true })
      .order('sibling_order', { ascending: true, nullsFirst: false })
      .order('full_name', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch approved persons: ${error.message}`);
    }

    const list = data ?? [];
    if (requestVersion === approvedPersonsVersion) {
      approvedPersonsCache = {
        data: list,
        expiresAt: Date.now() + APPROVED_PERSONS_TTL_MS,
      };
    }
    return list;
  })();

  approvedPersonsRequest = request;
  try {
    return await request;
  } finally {
    if (approvedPersonsRequest === request) {
      approvedPersonsRequest = null;
    }
  }
}

export async function getApprovedPersonById(personId: string): Promise<PublicPerson | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('persons')
    .select('*')
    .eq('id', personId)
    .eq('approval_status', 'approved')
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch person record: ${error.message}`);
  }

  return data;
}

/**
 * Fetches private contact details for a person.
 * Protected by RLS: only authorized administrators can read this table.
 */
export async function getPersonPrivateDetails(
  personId: string
): Promise<PersonPrivateDetails | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('person_private_details')
    .select('*')
    .eq('person_id', personId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch private person details: ${error.message}`);
  }

  return data;
}
