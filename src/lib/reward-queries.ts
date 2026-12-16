import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { REWARD_IMAGE_BUCKET } from "@/lib/reward-image";

export const rewardShopQuery = (userId: string, teacher: boolean) => queryOptions({
  queryKey: ["rewards", userId, teacher ? "teacher" : "student"],
  queryFn: async () => {
    const wallets = teacher ? { data: [], error: null } : await supabase.rpc("sync_reward_wallets");
    if (wallets.error) throw wallets.error;
    const [items, orders] = await Promise.all([
      supabase.from("reward_items").select("*").order("created_at"),
      supabase.from("reward_orders").select("*").order("created_at", { ascending: false }),
    ]);
    if (items.error) throw items.error;
    if (orders.error) throw orders.error;
    // Avatars shown in the shop: the student's own, or each ordering student's for the teacher.
    const people = teacher ? [...new Set((orders.data ?? []).map((o) => o.student_id))].slice(0, 300) : [userId];
    const profiles = people.length ? await supabase.from("profiles").select("id, name, avatar").in("id", people) : { data: [] };
    const avatars = Object.fromEntries((profiles.data ?? []).map((p) => [p.id, { name: p.name, avatar: p.avatar as unknown }]));
    const paths = (items.data ?? []).flatMap((i) => (i.image_path ? [i.image_path] : []));
    // A photo that fails to sign only hides itself; the catalog still opens.
    const signed = paths.length ? await supabase.storage.from(REWARD_IMAGE_BUCKET).createSignedUrls(paths, 3600) : { data: [] };
    const urls = new Map((signed.data ?? []).flatMap((u) => (u.path && u.signedUrl ? [[u.path, u.signedUrl] as const] : [])));
    return { wallets: wallets.data ?? [], items: (items.data ?? []).map((i) => ({ ...i, image_url: (i.image_path && urls.get(i.image_path)) || null })), orders: orders.data ?? [], avatars };
  },
  staleTime: 15_000,
});