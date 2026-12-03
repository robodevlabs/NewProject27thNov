import { getSupabaseClient } from '@/lib/supabase/client';
import type { PersonPrivateDetails, PublicPerson } from '@/types/genealogy';

/**
 * Service for approved public genealogy records and restricted private details.
 * UI components must use these functions rather than querying Supabase directly.
 */
export async function listApprovedPersons(): Promise<PublicPerson[]> {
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

  return data ?? [];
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
