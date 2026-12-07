DROP POLICY IF EXISTS "reward images read" ON storage.objects;
CREATE POLICY "reward images read" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'reward-images' AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.reward_items i
      WHERE i.image_path = storage.objects.name
        AND i.active
        AND (
          EXISTS (SELECT 1 FROM public.group_members m JOIN public.classes c ON c.id = m.class_id
                  WHERE m.student_id = (select auth.uid()) AND c.teacher_id = i.teacher_id)
          OR EXISTS (SELECT 1 FROM public.monitor_enrollments e
                     WHERE e.monitor_id = (select auth.uid()) AND e.teacher_id = i.teacher_id AND e.active)
        )
    )
  )
);