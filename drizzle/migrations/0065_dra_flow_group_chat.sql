CREATE TABLE public.group_assistant_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('student', 'assistant')),
 author_id uuid,
 mode text NOT NULL DEFAULT 'livre' CHECK (mode IN ('livre', 'ideias', 'escrita', 'banca', 'suporte')),
 content text NOT NULL CHECK (length(btrim(content)) BETWEEN 1 AND 8000),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT assistant_message_author CHECK ((role = 'student') = (author_id IS NOT NULL))
);
GRANT SELECT ON public.group_assistant_messages TO authenticated;
GRANT ALL ON public.group_assistant_messages TO service_role;
ALTER TABLE public.group_assistant_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY assistant_messages_read ON public.group_assistant_messages FOR SELECT TO authenticated USING (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid())) OR public.teaches_group(group_id)
);
CREATE INDEX group_assistant_messages_group_created_idx ON public.group_assistant_messages (group_id, created_at);