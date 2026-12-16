ALTER TABLE public.reward_orders
  DROP CONSTRAINT reward_orders_item_id_fkey,
  ALTER COLUMN item_id DROP NOT NULL,
  ADD CONSTRAINT reward_orders_item_id_fkey
    FOREIGN KEY (item_id) REFERENCES public.reward_items(id) ON DELETE SET NULL;