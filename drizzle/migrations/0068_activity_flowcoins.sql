CREATE TABLE public.activity_credits(
 student_id uuid NOT NULL,
 teacher_id uuid NOT NULL,
 group_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('checkin','diario')),
 ref_date date NOT NULL,
 points numeric(12,2) NOT NULL CHECK(points>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(student_id,teacher_id,group_id,kind,ref_date),
 FOREIGN KEY(student_id,teacher_id) REFERENCES public.reward_wallets(student_id,teacher_id)
);
GRANT SELECT ON public.activity_credits TO authenticated;
GRANT ALL ON public.activity_credits TO service_role;
ALTER TABLE public.activity_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY activity_credits_read ON public.activity_credits FOR SELECT TO authenticated USING(student_id=(select auth.uid()) OR teacher_id=(select auth.uid()));
CREATE INDEX activity_credits_teacher_idx ON public.activity_credits(teacher_id);
CREATE INDEX activity_credits_group_idx ON public.activity_credits(group_id);

-- Credits every current member of the team once per (kind, ref_date).
CREATE OR REPLACE FUNCTION public.credit_team_activity(_group_id uuid,_kind text,_ref_date date,_points numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tid uuid;
BEGIN
 SELECT c.teacher_id INTO tid FROM public.groups g JOIN public.classes c ON c.id=g.class_id WHERE g.id=_group_id;
 IF tid IS NULL THEN RETURN; END IF;
 INSERT INTO public.reward_wallets(student_id,teacher_id) SELECT m.student_id,tid FROM public.group_members m WHERE m.group_id=_group_id ON CONFLICT ON CONSTRAINT reward_wallets_pkey DO NOTHING;
 INSERT INTO public.activity_credits(student_id,teacher_id,group_id,kind,ref_date,points) SELECT m.student_id,tid,_group_id,_kind,_ref_date,_points FROM public.group_members m WHERE m.group_id=_group_id ON CONFLICT ON CONSTRAINT activity_credits_pkey DO NOTHING;
END;$$;
REVOKE ALL ON FUNCTION public.credit_team_activity(uuid,text,date,numeric) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.credit_checkin_coins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN PERFORM public.credit_team_activity(NEW.group_id,'checkin',NEW.week_start,10); RETURN NEW; END;$$;
REVOKE ALL ON FUNCTION public.credit_checkin_coins() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER group_checkins_coins AFTER INSERT ON public.group_checkins FOR EACH ROW EXECUTE FUNCTION public.credit_checkin_coins();

CREATE OR REPLACE FUNCTION public.credit_diary_coins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.photo_path IS NOT NULL AND length(btrim(NEW.content))>=3 THEN PERFORM public.credit_team_activity(NEW.group_id,'diario',NEW.entry_date,15); END IF;
 RETURN NEW;
END;$$;
REVOKE ALL ON FUNCTION public.credit_diary_coins() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER diary_entries_coins AFTER INSERT ON public.diary_entries FOR EACH ROW EXECUTE FUNCTION public.credit_diary_coins();

CREATE OR REPLACE FUNCTION public.sync_reward_wallets() RETURNS TABLE(teacher_id uuid,teacher_name text,earned numeric,spent numeric,balance numeric) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE membership record; award record; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 FOR membership IN SELECT DISTINCT c.teacher_id AS tid,m.class_id,m.group_id FROM public.group_members m JOIN public.classes c ON c.id=m.class_id WHERE m.student_id=uid ORDER BY tid,m.class_id,m.group_id LOOP
  INSERT INTO public.reward_wallets VALUES(uid,membership.tid) ON CONFLICT ON CONSTRAINT reward_wallets_pkey DO NOTHING;
  PERFORM 1 FROM public.reward_wallets w WHERE w.student_id=uid AND w.teacher_id=membership.tid FOR UPDATE;
  FOR award IN SELECT s.phase_number,CASE s.kind WHEN 'ouro' THEN 3 WHEN 'prata' THEN 2 WHEN 'bronze' THEN 1 WHEN 'honra' THEN 0.5 END AS points FROM public.medal_scoreboard(membership.class_id) s WHERE s.group_id=membership.group_id AND s.kind IS NOT NULL LOOP
   INSERT INTO public.reward_credits(student_id,teacher_id,group_id,phase_number,points) VALUES(uid,membership.tid,membership.group_id,award.phase_number,award.points) ON CONFLICT ON CONSTRAINT reward_credits_pkey DO UPDATE SET points=greatest(reward_credits.points,excluded.points);
  END LOOP;
 END LOOP;
 RETURN QUERY SELECT w.teacher_id,p.name,
  coalesce(cr.total,0)+coalesce(mc.total,0)+coalesce(ac.total,0),
  coalesce(o.total,0),
  coalesce(cr.total,0)+coalesce(mc.total,0)+coalesce(ac.total,0)-coalesce(o.total,0)
  FROM public.reward_wallets w JOIN public.profiles p ON p.id=w.teacher_id
  LEFT JOIN LATERAL(SELECT sum(c.points) AS total FROM public.reward_credits c WHERE c.student_id=uid AND c.teacher_id=w.teacher_id) cr ON true
  LEFT JOIN LATERAL(SELECT sum(c.points) AS total FROM public.mentorship_credits c WHERE c.student_id=uid AND c.teacher_id=w.teacher_id) mc ON true
  LEFT JOIN LATERAL(SELECT sum(c.points) AS total FROM public.activity_credits c WHERE c.student_id=uid AND c.teacher_id=w.teacher_id) ac ON true
  LEFT JOIN LATERAL(SELECT sum(r.cost) AS total FROM public.reward_orders r WHERE r.student_id=uid AND r.teacher_id=w.teacher_id) o ON true
  WHERE w.student_id=uid;
END;$$;

CREATE OR REPLACE FUNCTION public.redeem_reward(_item_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE item public.reward_items; membership record; available numeric; oid uuid; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM * FROM public.sync_reward_wallets(); SELECT * INTO item FROM public.reward_items WHERE id=_item_id FOR UPDATE;
 IF NOT FOUND OR NOT item.active THEN RAISE EXCEPTION 'Este item não está disponível.'; END IF;
 SELECT c.id,c.name INTO membership FROM public.group_members m JOIN public.classes c ON c.id=m.class_id WHERE m.student_id=uid AND c.teacher_id=item.teacher_id ORDER BY m.joined_at DESC LIMIT 1;
 IF NOT FOUND THEN SELECT NULL::uuid AS id,'Monitoria (3ª série)'::text AS name INTO membership FROM public.monitor_enrollments e WHERE e.monitor_id=uid AND e.teacher_id=item.teacher_id AND e.active; IF NOT FOUND THEN RAISE EXCEPTION 'Você não pertence a uma turma ou monitoria desta professora.'; END IF; END IF;
 PERFORM 1 FROM public.reward_wallets w WHERE w.student_id=uid AND w.teacher_id=item.teacher_id FOR UPDATE;
 SELECT coalesce((SELECT sum(c.points) FROM public.reward_credits c WHERE c.student_id=uid AND c.teacher_id=item.teacher_id),0)
  +coalesce((SELECT sum(c.points) FROM public.mentorship_credits c WHERE c.student_id=uid AND c.teacher_id=item.teacher_id),0)
  +coalesce((SELECT sum(c.points) FROM public.activity_credits c WHERE c.student_id=uid AND c.teacher_id=item.teacher_id),0)
  -coalesce((SELECT sum(o.cost) FROM public.reward_orders o WHERE o.student_id=uid AND o.teacher_id=item.teacher_id),0) INTO available;
 IF available<item.cost THEN RAISE EXCEPTION 'Saldo insuficiente para este resgate.'; END IF;
 INSERT INTO public.reward_orders(student_id,teacher_id,item_id,item_name,cost,class_id,class_name,student_name) VALUES(uid,item.teacher_id,item.id,item.name,item.cost,membership.id,membership.name,(SELECT name FROM public.profiles WHERE id=uid)) RETURNING id INTO oid; RETURN oid;
END;$$;