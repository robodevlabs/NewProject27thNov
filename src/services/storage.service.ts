import { getSupabaseClient } from '@/lib/supabase/client';

export const STORAGE_BUCKETS = {
  publicPhotos: 'public-member-photos',
  pendingPhotos: 'pending-member-photos',
  privateDocuments: 'private-supporting-documents',
} as const;

export type StorageBucketKey = keyof typeof STORAGE_BUCKETS;

export interface UploadedAsset {
  bucket: string;
  path: string;
}

/**
 * Storage abstraction isolating Supabase Storage operations so alternative
 * providers (e.g., Cloudflare Images or Cloudflare R2) can be swapped later
 * without changing UI or genealogy domain logic.
 */
export async function uploadAsset(
  bucketKey: StorageBucketKey,
  objectPath: string,
  file: File
): Promise<UploadedAsset> {
  const supabase = getSupabaseClient();
  const bucket = STORAGE_BUCKETS[bucketKey];

  const { data, error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    upsert: false,
    contentType: file.type || undefined,
  });

  if (error || !data) {
    throw new Error(`Failed to upload asset to ${bucket}: ${error?.message ?? 'Unknown error'}`);
  }

  return {
    bucket,
    path: data.path,
  };
}

/**
 * Returns a public URL for approved public profile photographs only.
 */
export function getPublicPhotoUrl(objectPath: string): string {
  const supabase = getSupabaseClient();
  const { data } = supabase.storage
    .from(STORAGE_BUCKETS.publicPhotos)
    .getPublicUrl(objectPath);

  return data.publicUrl;
}

/**
 * Creates a time-limited signed URL for private buckets (pending photos, supporting documents).
 * Access is governed by Supabase Storage RLS policies.
 */
export async function createPrivateAssetSignedUrl(
  bucketKey: Exclude<StorageBucketKey, 'publicPhotos'>,
  objectPath: string,
  expiresInSeconds = 300
): Promise<string> {
  const supabase = getSupabaseClient();
  const bucket = STORAGE_BUCKETS[bucketKey];

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSeconds);

  if (error || !data) {
    throw new Error(`Failed to sign asset URL: ${error?.message ?? 'Unknown error'}`);
  }

  return data.signedUrl;
}
