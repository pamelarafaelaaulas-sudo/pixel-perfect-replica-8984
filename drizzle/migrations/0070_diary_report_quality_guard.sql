-- Diary FlowCoins need the page photo and a real report: same word rule as the weekly check-in (mirrors diaryReportProblem in src/lib/diary.ts).
CREATE OR REPLACE FUNCTION public.credit_diary_coins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.photo_path IS NOT NULL AND public.checkin_meaningful_words(NEW.content) >= 4 THEN PERFORM public.credit_team_activity(NEW.group_id,'diario',NEW.entry_date,15); END IF;
 RETURN NEW;
END;$$;
REVOKE ALL ON FUNCTION public.credit_diary_coins() FROM PUBLIC,anon,authenticated;