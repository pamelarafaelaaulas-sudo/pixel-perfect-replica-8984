import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
    return { wallets: wallets.data ?? [], items: items.data ?? [], orders: orders.data ?? [] };
  },
  staleTime: 15_000,
});