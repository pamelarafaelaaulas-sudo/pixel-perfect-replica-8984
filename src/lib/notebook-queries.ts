import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const groupNotebookQuery = (groupId: string) => queryOptions({
  queryKey: ["group", groupId, "notebook"],
  queryFn: async () => {
    const { data, error } = await supabase.from("group_notebook_entries").select("*").eq("group_id", groupId).order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});