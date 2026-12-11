CREATE TABLE public.banner_post_its (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  x double precision NOT NULL CHECK (x >= 0 AND x <= 1),
  y double precision NOT NULL CHECK (y >= 0 AND y <= 1),
  note text NOT NULL CHECK (char_length(btrim(note)) BETWEEN 1 AND 400),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX banner_post_its_project_idx ON public.banner_post_its (project_id);
CREATE INDEX banner_post_its_group_idx ON public.banner_post_its (group_id);

GRANT SELECT, INSERT, DELETE ON public.banner_post_its TO authenticated;
GRANT ALL ON public.banner_post_its TO service_role;
ALTER TABLE public.banner_post_its ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teacher and members read banner post-its" ON public.banner_post_its
  FOR SELECT TO authenticated
  USING (public.teaches_group(group_id) OR public.is_group_member(group_id));
CREATE POLICY "Teacher adds post-its to own group banner" ON public.banner_post_its
  FOR INSERT TO authenticated
  WITH CHECK (public.teaches_group(group_id));
CREATE POLICY "Teacher removes post-its from own group banner" ON public.banner_post_its
  FOR DELETE TO authenticated
  USING (public.teaches_group(group_id));

-- The note always belongs to the project's real group and to the file on screen: the server fills them.
CREATE OR REPLACE FUNCTION public.prepare_banner_post_it()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p record;
BEGIN
  SELECT group_id, banner_file_path INTO p FROM public.projects WHERE id = NEW.project_id;
  IF p.group_id IS NULL THEN
    RAISE EXCEPTION 'Projeto não encontrado.';
  END IF;
  IF p.banner_file_path IS NULL THEN
    RAISE EXCEPTION 'O grupo ainda não enviou o arquivo do banner.';
  END IF;
  NEW.group_id := p.group_id;
  NEW.file_path := p.banner_file_path;
  NEW.created_by := auth.uid();
  NEW.created_at := now();
  NEW.note := btrim(NEW.note);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.prepare_banner_post_it() FROM public, anon, authenticated;

CREATE TRIGGER banner_post_its_prepare BEFORE INSERT ON public.banner_post_its
  FOR EACH ROW EXECUTE FUNCTION public.prepare_banner_post_it();