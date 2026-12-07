ALTER TABLE public.fair_attendees
  ADD COLUMN image_term_path text,
  ADD COLUMN image_term_name text,
  ADD COLUMN image_term_uploaded_at timestamptz;

ALTER TABLE public.fair_attendees
  ADD CONSTRAINT fair_attendees_term_path CHECK (image_term_path IS NULL OR image_term_path LIKE group_id::text || '/%');

DROP POLICY "members manage attendees" ON public.fair_attendees;

CREATE POLICY "members read attendees" ON public.fair_attendees FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "members add attendees" ON public.fair_attendees FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id) AND public.fair_approved(group_id)
    AND EXISTS (SELECT 1 FROM public.group_members m WHERE m.group_id = fair_attendees.group_id AND m.student_id = fair_attendees.student_id));

CREATE POLICY "members update attendees" ON public.fair_attendees FOR UPDATE TO authenticated
  USING (public.is_group_member(group_id) AND public.fair_approved(group_id))
  WITH CHECK (public.is_group_member(group_id) AND public.fair_approved(group_id)
    AND EXISTS (SELECT 1 FROM public.group_members m WHERE m.group_id = fair_attendees.group_id AND m.student_id = fair_attendees.student_id));

CREATE POLICY "members remove attendees" ON public.fair_attendees FOR DELETE TO authenticated
  USING (public.is_group_member(group_id) AND public.fair_approved(group_id));