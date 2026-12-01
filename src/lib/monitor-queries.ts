import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { monitorTeamsSchema, monitorDetailSchema } from "./monitor-rules";

export const monitorWorkspaceQuery = queryOptions({
  queryKey: ["monitor", "workspace"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("monitor_workspace");
    if (error) throw error;
    return monitorTeamsSchema.parse(data);
  },
});
export const monitorDetailQuery = (groupId: string) => queryOptions({
  queryKey: ["monitor", "group", groupId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("monitor_group_detail", { _group_id: groupId });
    if (error) throw error;
    return monitorDetailSchema.parse(data);
  },
});
export const checkinsQuery = (groupId: string) => queryOptions({
  queryKey: ["checkins", groupId],
  queryFn: async () => {
    const { data, error } = await supabase.from("group_checkins").select("*").eq("group_id", groupId).order("week_start", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});
export const monitorActivitiesQuery = (groupId?: string) => queryOptions({
  queryKey: ["monitor", "activities", groupId ?? "all"],
  queryFn: async () => {
    const query = supabase.from("monitor_activities").select("*").order("created_at", { ascending: false });
    const { data, error } = await (groupId ? query.eq("group_id", groupId) : query);
    if (error) throw error;
    return data ?? [];
  },
});
export const monitorAssignmentsQuery = queryOptions({
  queryKey: ["monitor", "assignments"],
  queryFn: async () => {
    const { data, error } = await supabase.from("monitor_assignments").select("*").eq("active", true);
    if (error) throw error;
    return data ?? [];
  },
});export const monitorInvitesQuery = queryOptions({
  queryKey: ["monitor", "invites"],
  queryFn: async () => {
    const { data, error } = await supabase.from("monitor_invites").select("id, code, used_by_name, used_at, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});
export const myMonitorsQuery = queryOptions({
  queryKey: ["monitor", "enrolled"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_monitors");
    if (error) throw error;
    return data ?? [];
  },
});
