import { supabase } from "@/integrations/supabase/client";
import { fitWithin } from "@/lib/reward-rules";

export const REWARD_IMAGE_BUCKET = "reward-images";

/** Browser-only: shrinks a product photo to a light JPEG (longest side 1200px) so phone photos load fast. */
export async function shrinkRewardImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, 1200);
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a foto neste navegador.");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("Não foi possível preparar a foto neste navegador.");
    return blob;
  } finally { bitmap.close(); }
}

/** Uploads the photo under the teacher's own folder and returns its path. */
export async function uploadRewardImage(teacherId: string, file: File) {
  const path = `${teacherId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(REWARD_IMAGE_BUCKET).upload(path, await shrinkRewardImage(file), { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

export async function removeRewardImage(path: string) {
  await supabase.storage.from(REWARD_IMAGE_BUCKET).remove([path]);
}
