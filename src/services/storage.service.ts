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

/**
 * Deletes an object from a Supabase Storage bucket.
 */
export async function removeAsset(
  bucketKey: StorageBucketKey,
  objectPath: string
): Promise<void> {
  if (!objectPath) return;
  const supabase = getSupabaseClient();
  const bucket = STORAGE_BUCKETS[bucketKey];

  const { error } = await supabase.storage.from(bucket).remove([objectPath]);
  if (error) {
    throw new Error(`Failed to remove asset from ${bucket}: ${error.message}`);
  }
}

/**
 * Uploads an optional registration portrait into the private pending-member-photos bucket.
 */
export async function uploadPendingRegistrationPhoto(file: File): Promise<UploadedAsset> {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : 'jpg';
  const objectPath = `submissions/${crypto.randomUUID()}.${safeExtension}`;
  return uploadAsset('pendingPhotos', objectPath, file);
}

/**
 * Promotes a pending registration photo from the private pending-member-photos bucket
 * into the public-member-photos bucket at the same object path, then cleans up the pending copy.
 */
export async function promotePendingPhotoToPublic(pendingPath: string): Promise<void> {
  if (!pendingPath) return;
  const supabase = getSupabaseClient();

  const { data: blob, error: downloadError } = await supabase.storage
    .from(STORAGE_BUCKETS.pendingPhotos)
    .download(pendingPath);

  if (downloadError || !blob) {
    throw new Error(
      `Failed to download pending photo: ${downloadError?.message ?? 'Unknown error'}`
    );
  }

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.publicPhotos)
    .upload(pendingPath, blob, {
      upsert: true,
      contentType: blob.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Failed to publish approved photo: ${uploadError.message}`);
  }

  // Best-effort cleanup of the pending copy after public upload succeeds.
  await supabase.storage.from(STORAGE_BUCKETS.pendingPhotos).remove([pendingPath]);
}
