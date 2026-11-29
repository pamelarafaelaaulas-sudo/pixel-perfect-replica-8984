CREATE TABLE public.group_notebook_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('link', 'note')),
 title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
 url text,
 category text,
 content text NOT NULL DEFAULT '' CHECK (length(content) <= 10000),
 created_by uuid NOT NULL DEFAULT auth.uid(),
 updated_by uuid NOT NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 version integer NOT NULL DEFAULT 1,
 CONSTRAINT notebook_entry_format CHECK (
  (kind = 'link' AND url ~* '^https?://[^/@[:space:]]+([/?#][^[:space:]]*)?$' AND length(url) <= 4000 AND category IN ('Artigo / Referência','Vídeo','Site de pesquisa','Material / Exemplo'))
  OR (kind = 'note' AND url IS NULL AND category IS NULL AND length(btrim(content)) > 0)
 )
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.group_notebook_entries TO authenticated;
GRANT ALL ON public.group_notebook_entries TO service_role;
ALTER TABLE public.group_notebook_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY notebook_read ON public.group_notebook_entries FOR SELECT TO authenticated USING (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid())) OR public.teaches_group(group_id)
);
CREATE POLICY notebook_insert ON public.group_notebook_entries FOR INSERT TO authenticated WITH CHECK (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid())) AND created_by = (select auth.uid()) AND updated_by = (select auth.uid())
);
CREATE POLICY notebook_update ON public.group_notebook_entries FOR UPDATE TO authenticated USING (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid()))
) WITH CHECK (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid())) AND updated_by = (select auth.uid())
);
CREATE POLICY notebook_delete ON public.group_notebook_entries FOR DELETE TO authenticated USING (
 group_id IN (SELECT group_id FROM public.group_members WHERE student_id = (select auth.uid()))
);
CREATE INDEX group_notebook_entries_group_updated_idx ON public.group_notebook_entries (group_id, updated_at DESC);
CREATE OR REPLACE FUNCTION public.guard_notebook_entry() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.group_id IS DISTINCT FROM OLD.group_id OR NEW.kind IS DISTINCT FROM OLD.kind OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
   RAISE EXCEPTION 'Não é permitido alterar a origem do registro.';
  END IF;
  NEW.version := OLD.version + 1;
 ELSE
  NEW.created_by := auth.uid();
  NEW.created_at := now();
  NEW.version := 1;
 END IF;
 NEW.updated_by := auth.uid();
 NEW.updated_at := now();
 RETURN NEW;
END;
$$;
CREATE TRIGGER guard_notebook_entry BEFORE INSERT OR UPDATE ON public.group_notebook_entries FOR EACH ROW EXECUTE FUNCTION public.guard_notebook_entry();