ALTER TABLE public.profiles ADD COLUMN avatar jsonb;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_shape CHECK (avatar IS NULL OR (jsonb_typeof(avatar) = 'object' AND length(avatar::text) <= 600));
COMMENT ON COLUMN public.profiles.avatar IS 'Avatar choices (option keys only) picked by the user; drawn by src/lib/avatar.ts';