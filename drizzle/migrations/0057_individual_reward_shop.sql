CREATE TABLE public.reward_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), teacher_id uuid NOT NULL REFERENCES public.profiles(id), name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 100), description text NOT NULL DEFAULT '', cost numeric(12,2) NOT NULL CHECK(cost>0 AND cost<'Infinity'::numeric), category text NOT NULL DEFAULT 'objeto' CHECK(category IN ('objeto','serviço')), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.reward_items TO authenticated;
GRANT ALL ON public.reward_items TO service_role;
ALTER TABLE public.reward_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY reward_items_read ON public.reward_items FOR SELECT TO authenticated USING(teacher_id=(select auth.uid()) OR (active AND EXISTS(SELECT 1 FROM public.group_members m JOIN public.classes c ON c.id=m.class_id WHERE m.student_id=(select auth.uid()) AND c.teacher_id=reward_items.teacher_id)));
CREATE POLICY reward_items_insert ON public.reward_items FOR INSERT TO authenticated WITH CHECK(teacher_id=(select auth.uid()) AND (select public.is_teacher()));
CREATE POLICY reward_items_update ON public.reward_items FOR UPDATE TO authenticated USING(teacher_id=(select auth.uid()) AND (select public.is_teacher())) WITH CHECK(teacher_id=(select auth.uid()) AND (select public.is_teacher()));
CREATE POLICY reward_items_delete ON public.reward_items FOR DELETE TO authenticated USING(teacher_id=(select auth.uid()) AND (select public.is_teacher()));
CREATE INDEX reward_items_teacher_idx ON public.reward_items(teacher_id,created_at DESC);
CREATE TABLE public.reward_wallets(student_id uuid NOT NULL REFERENCES public.profiles(id),teacher_id uuid NOT NULL REFERENCES public.profiles(id),PRIMARY KEY(student_id,teacher_id));
GRANT SELECT ON public.reward_wallets TO authenticated;
GRANT ALL ON public.reward_wallets TO service_role;
ALTER TABLE public.reward_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY reward_wallets_read ON public.reward_wallets FOR SELECT TO authenticated USING(student_id=(select auth.uid()) OR teacher_id=(select auth.uid()));
CREATE INDEX reward_wallets_teacher_idx ON public.reward_wallets(teacher_id);
CREATE TABLE public.reward_credits(student_id uuid NOT NULL,teacher_id uuid NOT NULL,group_id uuid NOT NULL,phase_number integer NOT NULL,points numeric(12,2) NOT NULL CHECK(points IN (0.5,1,2,3)),created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(student_id,teacher_id,group_id,phase_number),FOREIGN KEY(student_id,teacher_id) REFERENCES public.reward_wallets(student_id,teacher_id));
GRANT SELECT ON public.reward_credits TO authenticated;
GRANT ALL ON public.reward_credits TO service_role;
ALTER TABLE public.reward_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY reward_credits_read ON public.reward_credits FOR SELECT TO authenticated USING(student_id=(select auth.uid()) OR teacher_id=(select auth.uid()));
CREATE INDEX reward_credits_teacher_idx ON public.reward_credits(teacher_id);
CREATE TABLE public.reward_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),student_id uuid NOT NULL,teacher_id uuid NOT NULL,item_id uuid NOT NULL REFERENCES public.reward_items(id),item_name text NOT NULL,cost numeric(12,2) NOT NULL CHECK(cost>0 AND cost<'Infinity'::numeric),class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,class_name text NOT NULL,student_name text NOT NULL,status text NOT NULL DEFAULT 'pendente' CHECK(status IN ('pendente','entregue')),created_at timestamptz NOT NULL DEFAULT now(),delivered_at timestamptz,FOREIGN KEY(student_id,teacher_id) REFERENCES public.reward_wallets(student_id,teacher_id));
GRANT SELECT ON public.reward_orders TO authenticated;
GRANT ALL ON public.reward_orders TO service_role;
ALTER TABLE public.reward_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY reward_orders_read ON public.reward_orders FOR SELECT TO authenticated USING(student_id=(select auth.uid()) OR teacher_id=(select auth.uid()));
CREATE INDEX reward_orders_student_idx ON public.reward_orders(student_id,teacher_id,created_at DESC);
CREATE INDEX reward_orders_teacher_idx ON public.reward_orders(teacher_id,created_at DESC);
CREATE INDEX reward_orders_item_idx ON public.reward_orders(item_id);
CREATE INDEX reward_orders_class_idx ON public.reward_orders(class_id);
CREATE OR REPLACE FUNCTION public.sync_reward_wallets() RETURNS TABLE(teacher_id uuid,teacher_name text,earned numeric,spent numeric,balance numeric) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE membership record; award record; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 FOR membership IN SELECT DISTINCT c.teacher_id AS tid,m.class_id,m.group_id FROM public.group_members m JOIN public.classes c ON c.id=m.class_id WHERE m.student_id=uid LOOP
  INSERT INTO public.reward_wallets VALUES(uid,membership.tid) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.reward_wallets w WHERE w.student_id=uid AND w.teacher_id=membership.tid FOR UPDATE;
  FOR award IN SELECT s.phase_number,CASE s.kind WHEN 'ouro' THEN 3 WHEN 'prata' THEN 2 WHEN 'bronze' THEN 1 WHEN 'honra' THEN 0.5 END AS points FROM public.medal_scoreboard(membership.class_id) s WHERE s.group_id=membership.group_id AND s.kind IS NOT NULL LOOP
   INSERT INTO public.reward_credits(student_id,teacher_id,group_id,phase_number,points) VALUES(uid,membership.tid,membership.group_id,award.phase_number,award.points) ON CONFLICT(student_id,teacher_id,group_id,phase_number) DO UPDATE SET points=greatest(reward_credits.points,excluded.points);
  END LOOP;
 END LOOP;
 RETURN QUERY SELECT w.teacher_id,p.name,coalesce(cr.total,0),coalesce(o.total,0),coalesce(cr.total,0)-coalesce(o.total,0) FROM public.reward_wallets w JOIN public.profiles p ON p.id=w.teacher_id LEFT JOIN LATERAL(SELECT sum(c.points) AS total FROM public.reward_credits c WHERE c.student_id=uid AND c.teacher_id=w.teacher_id) cr ON true LEFT JOIN LATERAL(SELECT sum(r.cost) AS total FROM public.reward_orders r WHERE r.student_id=uid AND r.teacher_id=w.teacher_id) o ON true WHERE w.student_id=uid;
END;$$;
REVOKE ALL ON FUNCTION public.sync_reward_wallets() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sync_reward_wallets() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.redeem_reward(_item_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE item public.reward_items; membership record; available numeric; oid uuid; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM * FROM public.sync_reward_wallets();
 SELECT * INTO item FROM public.reward_items WHERE id=_item_id FOR UPDATE;
 IF NOT FOUND OR NOT item.active THEN RAISE EXCEPTION 'Este item não está disponível.'; END IF;
 SELECT c.id,c.name INTO membership FROM public.group_members m JOIN public.classes c ON c.id=m.class_id WHERE m.student_id=uid AND c.teacher_id=item.teacher_id ORDER BY m.joined_at DESC LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Você não pertence a uma turma desta professora.'; END IF;
 PERFORM 1 FROM public.reward_wallets w WHERE w.student_id=uid AND w.teacher_id=item.teacher_id FOR UPDATE;
 SELECT coalesce((SELECT sum(c.points) FROM public.reward_credits c WHERE c.student_id=uid AND c.teacher_id=item.teacher_id),0)-coalesce((SELECT sum(o.cost) FROM public.reward_orders o WHERE o.student_id=uid AND o.teacher_id=item.teacher_id),0) INTO available;
 IF available<item.cost THEN RAISE EXCEPTION 'Saldo insuficiente para este resgate.'; END IF;
 INSERT INTO public.reward_orders(student_id,teacher_id,item_id,item_name,cost,class_id,class_name,student_name) VALUES(uid,item.teacher_id,item.id,item.name,item.cost,membership.id,membership.name,(SELECT name FROM public.profiles WHERE id=uid)) RETURNING id INTO oid;
 RETURN oid;
END;$$;
REVOKE ALL ON FUNCTION public.redeem_reward(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.redeem_reward(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.deliver_reward(_order_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.reward_orders SET status='entregue',delivered_at=coalesce(delivered_at,now()) WHERE id=_order_id AND teacher_id=auth.uid() AND public.is_teacher();
 IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado ou sem permissão.'; END IF;
END;$$;
REVOKE ALL ON FUNCTION public.deliver_reward(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.deliver_reward(uuid) TO authenticated,service_role;