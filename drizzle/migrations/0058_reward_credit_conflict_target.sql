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
 RETURN QUERY SELECT w.teacher_id,p.name,coalesce(cr.total,0),coalesce(o.total,0),coalesce(cr.total,0)-coalesce(o.total,0) FROM public.reward_wallets w JOIN public.profiles p ON p.id=w.teacher_id LEFT JOIN LATERAL(SELECT sum(c.points) AS total FROM public.reward_credits c WHERE c.student_id=uid AND c.teacher_id=w.teacher_id) cr ON true LEFT JOIN LATERAL(SELECT sum(r.cost) AS total FROM public.reward_orders r WHERE r.student_id=uid AND r.teacher_id=w.teacher_id) o ON true WHERE w.student_id=uid;
END;$$;