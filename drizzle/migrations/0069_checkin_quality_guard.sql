CREATE OR REPLACE FUNCTION public.checkin_meaningful_words(_t text) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT count(DISTINCT w)::int
  FROM regexp_split_to_table(regexp_replace(translate(lower(coalesce(_t, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', ' ', 'g'), ' ') AS w
  WHERE length(w) >= 3 AND w ~ '[aeiou]' AND w !~ '(.)\1\1'
    AND w <> ALL (ARRAY['nao','sim','nada','nenhum','nenhuma','nenhuns','okay','sla','sei','tudo','certo','bem','sem','novidade','novidades','blz','beleza','normal','tranquilo','legal','bom','boa','otimo','teste','testando','coisa','coisas','algo','ainda','igual','mesmo','mesma'])
$$;
REVOKE ALL ON FUNCTION public.checkin_meaningful_words(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkin_meaningful_words(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_group_checkin(_group_id uuid, _progress text, _blocker text, _next_step text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
  IF NOT public.is_group_member(_group_id) THEN RAISE EXCEPTION 'Você não pertence a esta equipe.'; END IF;
  IF public.checkin_meaningful_words(_progress) < 4 THEN RAISE EXCEPTION 'Conte o que a equipe fez nesta semana com pelo menos 4 palavras. Respostas como "não", "nada" ou "ok" não valem.'; END IF;
  IF public.checkin_meaningful_words(_next_step) < 3 THEN RAISE EXCEPTION 'Escreva o próximo passo da equipe com pelo menos 3 palavras.'; END IF;
  INSERT INTO public.group_checkins(group_id,student_id,week_start,progress,blocker,next_step) VALUES(_group_id,auth.uid(),date_trunc('week',now() AT TIME ZONE 'America/Campo_Grande')::date,btrim(_progress),btrim(coalesce(_blocker,'')),btrim(_next_step));
END; $$;