ALTER TABLE public.mentorship_credits DROP CONSTRAINT mentorship_credits_activity_id_fkey;
COMMENT ON COLUMN public.mentorship_credits.activity_id IS 'Immutable source UUID: retained after activity/group deletion so earned wallet credits remain stable; inserted only by validate_monitor_activity.';
ALTER TABLE public.monitor_activities DROP CONSTRAINT monitor_activities_assignment_id_fkey;
ALTER TABLE public.monitor_activities ADD CONSTRAINT monitor_activities_assignment_id_fkey FOREIGN KEY(assignment_id) REFERENCES public.monitor_assignments(id) ON DELETE CASCADE;
ALTER TABLE public.monitor_activities DROP CONSTRAINT monitor_activities_group_id_fkey;
ALTER TABLE public.monitor_activities ADD CONSTRAINT monitor_activities_group_id_fkey FOREIGN KEY(group_id) REFERENCES public.groups(id) ON DELETE CASCADE;