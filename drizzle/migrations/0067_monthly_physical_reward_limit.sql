ALTER TABLE public.reward_orders ADD COLUMN item_category text NOT NULL DEFAULT 'objeto' CHECK (item_category IN ('objeto','serviço'));
UPDATE public.reward_orders o SET item_category=i.category FROM public.reward_items i WHERE i.id=o.item_id;
COMMENT ON COLUMN public.reward_orders.item_category IS 'Category snapshot at redemption; physical redemptions are limited per student and calendar month in America/Cuiaba.';
CREATE OR REPLACE FUNCTION public.guard_monthly_physical_reward() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE redemption_time timestamptz; month_start timestamptz; month_end timestamptz;
BEGIN
 SELECT category INTO NEW.item_category FROM public.reward_items WHERE id=NEW.item_id;
 IF NEW.item_category IS NULL THEN RAISE EXCEPTION 'Item não encontrado.'; END IF;
 -- Serialize all shops for this student before checking the monthly allowance.
 PERFORM 1 FROM public.profiles WHERE id=NEW.student_id FOR UPDATE;
 redemption_time:=clock_timestamp();
 NEW.created_at:=redemption_time;
 IF NEW.item_category='objeto' THEN
  month_start:=date_trunc('month',redemption_time AT TIME ZONE 'America/Cuiaba') AT TIME ZONE 'America/Cuiaba';
  month_end:=(date_trunc('month',redemption_time AT TIME ZONE 'America/Cuiaba')+interval '1 month') AT TIME ZONE 'America/Cuiaba';
  IF EXISTS(SELECT 1 FROM public.reward_orders o WHERE o.student_id=NEW.student_id AND o.item_category='objeto' AND o.created_at>=month_start AND o.created_at<month_end) THEN
   RAISE EXCEPTION 'Você já resgatou um item físico neste mês. Novo resgate físico disponível no próximo mês.';
  END IF;
 END IF;
 RETURN NEW;
END;$$;
REVOKE ALL ON FUNCTION public.guard_monthly_physical_reward() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_monthly_physical_reward BEFORE INSERT ON public.reward_orders FOR EACH ROW EXECUTE FUNCTION public.guard_monthly_physical_reward();