import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@manup/shared";

type Db = SupabaseClient<Database>;

const BUCKET = "chat-images";

// Removes one ministry's chat photos that no message carries any more: photos
// queued when their message went (0023), and uploads never posted (over a day old).
// Supabase blocks deleting storage objects from SQL, so this goes through the
// Storage API with the service role. A path already gone is simply dropped from the
// queue. Every path is checked to sit under this ministry's folder first.
export async function cleanupChatImages(db: Db, ministryId: string) {
  const { data, error } = await db.rpc("chat_images_to_remove", { p_ministry: ministryId, p_limit: 500 });
  if (error) throw new Error(`chat_images_to_remove: ${error.message}`);
  const paths = (data ?? []).map((r) => r.path).filter((p) => p.startsWith(`${ministryId}/`));
  if (!paths.length) return { removed: 0 };

  const { error: removeError } = await db.storage.from(BUCKET).remove(paths);
  if (removeError) throw new Error(`storage remove: ${removeError.message}`);

  const { error: queueError } = await db.from("chat_image_deletions").delete().eq("ministry_id", ministryId).in("path", paths);
  if (queueError) throw new Error(`chat_image_deletions: ${queueError.message}`);
  return { removed: paths.length };
}
