CREATE TABLE public.monitor_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  used_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  used_by_name text,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.monitor_invites TO authenticated;
GRANT ALL ON public.monitor_invites TO service_role;
ALTER TABLE public.monitor_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY monitor_invites_read ON public.monitor_invites FOR SELECT TO authenticated
  USING (teacher_id = (select auth.uid()) AND (select public.is_teacher()));
CREATE POLICY monitor_invites_insert ON public.monitor_invites FOR INSERT TO authenticated
  WITH CHECK (teacher_id = (select auth.uid()) AND (select public.is_teacher()) AND used_by IS NULL AND used_at IS NULL AND used_by_name IS NULL);
CREATE POLICY monitor_invites_delete ON public.monitor_invites FOR DELETE TO authenticated
  USING (teacher_id = (select auth.uid()) AND (select public.is_teacher()) AND used_by IS NULL);
CREATE INDEX monitor_invites_teacher_idx ON public.monitor_invites(teacher_id, created_at DESC);
CREATE INDEX monitor_invites_used_by_idx ON public.monitor_invites(used_by);

CREATE FUNCTION public.consume_monitor_invite(_user_id uuid, _code text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _inv public.monitor_invites;
BEGIN
  IF public.has_role(_user_id, 'teacher') THEN RETURN false; END IF;
  SELECT * INTO _inv FROM public.monitor_invites WHERE code = upper(trim(_code)) AND used_by IS NULL FOR UPDATE;
  IF NOT FOUND OR _inv.teacher_id = _user_id THEN RETURN false; END IF;
  UPDATE public.monitor_invites SET used_by = _user_id, used_at = now(),
    used_by_name = (SELECT name FROM public.profiles WHERE id = _user_id) WHERE id = _inv.id;
  INSERT INTO public.user_roles(user_id, role) VALUES (_user_id, 'student') ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles(user_id, role) VALUES (_user_id, 'monitor') ON CONFLICT DO NOTHING;
  INSERT INTO public.monitor_enrollments(teacher_id, monitor_id) VALUES (_inv.teacher_id, _user_id)
    ON CONFLICT (teacher_id, monitor_id) DO UPDATE SET active = true;
  INSERT INTO public.reward_wallets VALUES (_user_id, _inv.teacher_id) ON CONFLICT ON CONSTRAINT reward_wallets_pkey DO NOTHING;
  RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.consume_monitor_invite(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_monitor_invite(uuid, text) TO service_role;

CREATE FUNCTION public.redeem_monitor_invite(_code text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta primeiro'; END IF;
  IF public.is_teacher() THEN RAISE EXCEPTION 'Conta de professora não pode ser monitora.'; END IF;
  IF NOT public.consume_monitor_invite(auth.uid(), _code) THEN
    RAISE EXCEPTION 'Código de monitor inválido ou já usado';
  END IF;
END; $$;
REVOKE ALL ON FUNCTION public.redeem_monitor_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_monitor_invite(text) TO authenticated, service_role;

CREATE FUNCTION public.my_monitors() RETURNS TABLE(monitor_id uuid, name text, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.monitor_id, p.name, p.email FROM public.monitor_enrollments e JOIN public.profiles p ON p.id = e.monitor_id
  WHERE e.teacher_id = auth.uid() AND e.active AND public.is_teacher() ORDER BY p.name;
$$;
REVOKE ALL ON FUNCTION public.my_monitors() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_monitors() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.assign_monitor(_monitor_id uuid, _group_id uuid, _elementary_year integer DEFAULT NULL::integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ BEGIN
 IF NOT public.teaches_group(_group_id) OR NOT (
      (public.teaches_student(_monitor_id) AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_monitor_id AND role::text='student'))
      OR EXISTS(SELECT 1 FROM public.monitor_enrollments e WHERE e.teacher_id=auth.uid() AND e.monitor_id=_monitor_id AND e.active)
    ) THEN RAISE EXCEPTION 'Escolha um aluno da sua turma ou um monitor convidado e uma equipe sob sua orientação.'; END IF;
 IF EXISTS(SELECT 1 FROM public.group_members WHERE group_id=_group_id AND student_id=_monitor_id) THEN RAISE EXCEPTION 'O monitor não pode tutorar a própria equipe.'; END IF;
 INSERT INTO public.monitor_enrollments(teacher_id,monitor_id) VALUES(auth.uid(),_monitor_id) ON CONFLICT(teacher_id,monitor_id) DO UPDATE SET active=true;
 INSERT INTO public.user_roles(user_id,role) VALUES(_monitor_id,'monitor'::public.app_role) ON CONFLICT(user_id,role) DO NOTHING;
 INSERT INTO public.monitor_assignments(teacher_id,monitor_id,group_id,elementary_year) VALUES(auth.uid(),_monitor_id,_group_id,_elementary_year) ON CONFLICT(monitor_id,group_id) DO UPDATE SET elementary_year=excluded.elementary_year,teacher_id=excluded.teacher_id,active=true;
 INSERT INTO public.reward_wallets VALUES(_monitor_id,auth.uid()) ON CONFLICT ON CONSTRAINT reward_wallets_pkey DO NOTHING; END; $function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _invite TEXT := NULLIF(trim(NEW.raw_user_meta_data->>'teacher_invite'), '');
  _minvite TEXT := NULLIF(trim(NEW.raw_user_meta_data->>'monitor_invite'), '');
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'name', ''), NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;

  IF _invite IS NOT NULL THEN
    IF NOT public.consume_teacher_invite(NEW.id, _invite) THEN
      RAISE EXCEPTION 'TEACHER_INVITE_INVALID';
    END IF;
    RETURN NEW;
  END IF;

  -- The very first account ever becomes a teacher; everyone else is a student
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'teacher') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'teacher') ON CONFLICT DO NOTHING;
  END IF;
  IF _minvite IS NOT NULL THEN
    IF NOT public.consume_monitor_invite(NEW.id, _minvite) THEN
      RAISE EXCEPTION 'MONITOR_INVITE_INVALID';
    END IF;
    RETURN NEW;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.id) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;