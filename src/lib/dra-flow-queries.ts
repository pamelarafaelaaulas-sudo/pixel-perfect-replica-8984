import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** The group's shared conversation with Dra. Flow, oldest first. */
export const draFlowQuery = (groupId: string) => queryOptions({
  queryKey: ["dra-flow", groupId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("group_assistant_messages")
      .select("id, role, author_id, mode, content, created_at")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []).reverse();
  },
});
