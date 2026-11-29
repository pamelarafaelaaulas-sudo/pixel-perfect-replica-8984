DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.article_problem(public.projects)'::regprocedure) INTO definition;
  IF position('''[#?].*$''' IN definition) = 0 THEN
    RAISE EXCEPTION 'Expected article URL normalization not found; refusing to alter other validation rules';
  END IF;
  -- Query parameters identify articles (e.g. SciELO pid). Strip only fragments.
  EXECUTE replace(definition, '''[#?].*$''', '''#.*$''');
END
$migration$;