CREATE TABLE public.banner_print_approvals (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  approved_by uuid NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT now(),
  file_path text NOT NULL,
  file_name text
);
CREATE INDEX banner_print_approvals_group_idx ON public.banner_print_approvals (group_id);

GRANT SELECT, INSERT, DELETE ON public.banner_print_approvals TO authenticated;
GRANT ALL ON public.banner_print_approvals TO service_role;
ALTER TABLE public.banner_print_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teacher and members read banner print approval" ON public.banner_print_approvals
  FOR SELECT TO authenticated
  USING (public.teaches_group(group_id) OR public.is_group_member(group_id));
CREATE POLICY "Teacher approves own group banner for print" ON public.banner_print_approvals
  FOR INSERT TO authenticated
  WITH CHECK (public.teaches_group(group_id));
CREATE POLICY "Teacher withdraws own group banner print approval" ON public.banner_print_approvals
  FOR DELETE TO authenticated
  USING (public.teaches_group(group_id));

-- The approval always describes the project's real state: group, teacher, time and file come from the server.
CREATE OR REPLACE FUNCTION public.prepare_banner_print_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _p public.projects;
BEGIN
  SELECT * INTO _p FROM public.projects WHERE id = NEW.project_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Projeto não encontrado.';
  END IF;
  IF _p.banner_file_path IS NULL THEN
    RAISE EXCEPTION 'O grupo ainda não enviou o arquivo do banner.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.phase_submissions s WHERE s.project_id = _p.id AND s.phase_number = 13) THEN
    RAISE EXCEPTION 'O grupo ainda não entregou a etapa do banner.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.banner_reviews r WHERE r.project_id = _p.id AND r.resubmitted_at IS NULL) THEN
    RAISE EXCEPTION 'Há uma devolutiva aguardando nova versão. Espere o reenvio ou cancele a devolutiva antes de liberar.';
  END IF;
  NEW.group_id := _p.group_id;
  NEW.approved_by := auth.uid();
  NEW.approved_at := now();
  NEW.file_path := _p.banner_file_path;
  NEW.file_name := _p.banner_file_name;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.prepare_banner_print_approval() FROM public, anon, authenticated;

CREATE TRIGGER banner_print_approvals_prepare BEFORE INSERT ON public.banner_print_approvals
  FOR EACH ROW EXECUTE FUNCTION public.prepare_banner_print_approval();

-- A banner released for printing stays locked: a new feedback round would reopen the file to the group.
CREATE OR REPLACE FUNCTION public.guard_review_after_print_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.banner_print_approvals a WHERE a.project_id = NEW.project_id) THEN
    RAISE EXCEPTION 'Este banner já está liberado para a gráfica. Retire a liberação antes de pedir uma nova versão.';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_review_after_print_approval() FROM public, anon, authenticated;

CREATE TRIGGER banner_reviews_print_lock BEFORE INSERT ON public.banner_reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_after_print_approval();