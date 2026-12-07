ALTER TABLE public.reward_items ADD COLUMN image_path text;
ALTER TABLE public.reward_items ADD CONSTRAINT reward_items_image_path_own CHECK (image_path IS NULL OR image_path LIKE teacher_id::text || '/%');
CREATE INDEX reward_items_image_path_idx ON public.reward_items(image_path) WHERE image_path IS NOT NULL;

CREATE POLICY "reward images read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'reward-images' AND (
  (storage.foldername(name))[1] = (select auth.uid())::text
  OR EXISTS (SELECT 1 FROM public.reward_items i WHERE i.image_path = storage.objects.name)
));
CREATE POLICY "reward images teacher insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'reward-images' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.is_teacher()));
CREATE POLICY "reward images teacher delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'reward-images' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.is_teacher()));