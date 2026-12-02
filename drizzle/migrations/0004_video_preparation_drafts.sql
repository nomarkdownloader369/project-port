ALTER TYPE public.video_quality ADD VALUE IF NOT EXISTS 'Unknown';
CREATE TABLE public.video_preparation_drafts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cloudfam_file_id bigint NOT NULL UNIQUE CHECK (cloudfam_file_id > 0),
 cloudfam_file_code text, original_filename text NOT NULL, source_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
 metadata jsonb NOT NULL DEFAULT '[]'::jsonb, primary_language text NOT NULL DEFAULT 'en' CHECK (primary_language='en'),
 thumbnail_url text, playback_url text, verified_quality text CHECK (verified_quality IN ('1080p','2K','4K')),
 video_id uuid UNIQUE REFERENCES public.videos(id) ON DELETE RESTRICT, prepared_by uuid NOT NULL,
 status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','ready','error','submitted')),
 error text, version integer NOT NULL DEFAULT 1, attempt_token uuid, last_attempt_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.video_preparation_drafts TO authenticated;
GRANT ALL ON public.video_preparation_drafts TO service_role;
ALTER TABLE public.video_preparation_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators read private preparation drafts" ON public.video_preparation_drafts FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE FUNCTION public.preparation_valid_url(_url text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT _url IS NULL OR (length(_url)<=2048 AND _url ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:443)?(/[^[:space:]<>]*)?$' AND _url !~* '^https://([0-9.]+|[^/]*\.(local|localhost|internal|test|invalid|example))(:443)?(/|$)');
$$;
CREATE FUNCTION public.preparation_validate_metadata(_metadata jsonb) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE e jsonb; t jsonb; locales text[] := '{}';
BEGIN
 IF jsonb_typeof(_metadata) <> 'array' OR jsonb_array_length(_metadata)>20 THEN RETURN false; END IF;
 FOR e IN SELECT value FROM jsonb_array_elements(_metadata) LOOP
  IF jsonb_typeof(e)<>'object' OR NOT e ?& ARRAY['locale','title','description','category_id','category_label','tags','status'] OR (SELECT count(*) FROM jsonb_object_keys(e))<>7 THEN RETURN false; END IF;
  IF jsonb_typeof(e->'locale')<>'string' OR length(e->>'locale')>35 OR e->>'locale' !~ '^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$' OR e->>'locale'=ANY(locales) THEN RETURN false; END IF;
  locales := array_append(locales,e->>'locale');
  IF jsonb_typeof(e->'title')<>'string' OR length(trim(e->>'title')) NOT BETWEEN 3 AND 150 OR jsonb_typeof(e->'description')<>'string' OR length(e->>'description')>3000 OR jsonb_typeof(e->'category_label')<>'string' OR length(e->>'category_label')>100 OR e->>'status' NOT IN ('generated','edited') THEN RETURN false; END IF;
  IF e->'category_id'<>'null'::jsonb AND (jsonb_typeof(e->'category_id')<>'string' OR e->>'category_id' NOT IN ('Japanese','JAV','Uncensored','HD','1080p','2K','4K','New','Popular','Trending')) THEN RETURN false; END IF;
  IF jsonb_typeof(e->'tags')<>'array' OR jsonb_array_length(e->'tags')>15 THEN RETURN false; END IF;
  FOR t IN SELECT value FROM jsonb_array_elements(e->'tags') LOOP IF jsonb_typeof(t)<>'string' OR length(trim(t #>> '{}')) NOT BETWEEN 1 AND 60 THEN RETURN false; END IF; END LOOP;
 END LOOP;
 RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END $$;
ALTER TABLE public.video_preparation_drafts ADD CONSTRAINT preparation_metadata_valid CHECK (public.preparation_validate_metadata(metadata)), ADD CONSTRAINT preparation_playback_valid CHECK (public.preparation_valid_url(playback_url)), ADD CONSTRAINT preparation_thumbnail_valid CHECK (public.preparation_valid_url(thumbnail_url));

CREATE FUNCTION public.manage_video_preparation(_action text, _payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.video_preparation_drafts; en jsonb; vid uuid; incoming jsonb; token uuid; file_id bigint;
BEGIN
 IF auth.uid() IS NULL OR coalesce(auth.role(),'')<>'authenticated' OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF _action='claim' THEN
  file_id := (_payload->>'file_id')::bigint;
  PERFORM pg_advisory_xact_lock(hashtext('javwave.preparation.' || auth.uid()::text));
  SELECT * INTO d FROM public.video_preparation_drafts WHERE cloudfam_file_id=file_id FOR UPDATE;
  IF d.video_id IS NOT NULL THEN RETURN to_jsonb(d); END IF;
  IF d.id IS NOT NULL AND NOT coalesce((_payload->>'confirmed')::boolean,false) THEN RETURN to_jsonb(d); END IF;
  IF EXISTS (SELECT 1 FROM public.video_preparation_drafts WHERE prepared_by=auth.uid() AND status='processing' AND last_attempt_at>now()-interval '15 minutes') THEN RAISE EXCEPTION 'A preparation is already running; do not retry it' USING ERRCODE='55000'; END IF;
  IF d.last_attempt_at>now()-interval '60 seconds' OR (SELECT count(*) FROM public.video_preparation_drafts WHERE prepared_by=auth.uid() AND last_attempt_at>now()-interval '1 minute')>=10 THEN RAISE EXCEPTION 'Preparation rate limit: wait one minute' USING ERRCODE='54000'; END IF;
  token := gen_random_uuid();
  IF d.id IS NULL THEN
   INSERT INTO public.video_preparation_drafts(cloudfam_file_id,cloudfam_file_code,original_filename,source_metadata,prepared_by,attempt_token,last_attempt_at)
    VALUES(file_id,left(_payload->>'file_code',500),left(_payload->>'filename',500),_payload->'source',auth.uid(),token,now()) RETURNING * INTO d;
  ELSE
   UPDATE public.video_preparation_drafts SET status='processing',error=NULL,attempt_token=token,last_attempt_at=now(),prepared_by=auth.uid(),version=version+1,updated_at=now() WHERE id=d.id RETURNING * INTO d;
  END IF;
  RETURN to_jsonb(d);
 END IF;
 SELECT * INTO d FROM public.video_preparation_drafts WHERE id=(_payload->>'id')::uuid FOR UPDATE;
 IF d.id IS NULL THEN RAISE EXCEPTION 'Draft not found'; END IF;
 IF d.video_id IS NOT NULL THEN
  IF _action='submit' THEN RETURN to_jsonb(d); END IF;
  RAISE EXCEPTION 'Submitted draft is locked';
 END IF;
 IF _action='finish' OR _action='fail' THEN
  IF d.attempt_token IS DISTINCT FROM (_payload->>'token')::uuid OR d.status<>'processing' THEN RAISE EXCEPTION 'Preparation attempt changed'; END IF;
  IF _action='finish' THEN
   incoming := _payload->'metadata';
   IF NOT public.preparation_validate_metadata(incoming) THEN RAISE EXCEPTION 'Invalid generated metadata'; END IF;
   SELECT d.metadata || coalesce(jsonb_agg(e),'[]'::jsonb) INTO incoming FROM jsonb_array_elements(incoming) e WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(d.metadata) old WHERE old->>'locale'=e->>'locale');
   UPDATE public.video_preparation_drafts SET metadata=incoming,status='ready',error=NULL,attempt_token=NULL,version=version+1,updated_at=now() WHERE id=d.id RETURNING * INTO d;
  ELSE
   UPDATE public.video_preparation_drafts SET status='error',error=left(_payload->>'error',500),attempt_token=NULL,version=version+1,updated_at=now() WHERE id=d.id RETURNING * INTO d;
  END IF;
 ELSIF _action='save' THEN
  IF d.status='processing' OR d.version<>(_payload->>'version')::integer THEN RAISE EXCEPTION 'Draft changed; reload before saving'; END IF;
  IF NOT public.preparation_validate_metadata(_payload->'metadata') THEN RAISE EXCEPTION 'Invalid metadata'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(d.metadata) old WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_payload->'metadata') e WHERE old->>'locale'=e->>'locale')) THEN RAISE EXCEPTION 'Existing translations cannot be removed'; END IF;
  SELECT coalesce(jsonb_agg(e || jsonb_build_object('status','edited')),'[]'::jsonb) INTO incoming FROM jsonb_array_elements(_payload->'metadata') e;
  UPDATE public.video_preparation_drafts SET metadata=incoming,playback_url=nullif(_payload->>'playback_url',''),thumbnail_url=nullif(_payload->>'thumbnail_url',''),status='ready',error=NULL,version=version+1,updated_at=now() WHERE id=d.id RETURNING * INTO d;
 ELSIF _action='submit' THEN
  IF d.status<>'ready' OR d.version<>(_payload->>'version')::integer THEN RAISE EXCEPTION 'Save a ready draft before submitting'; END IF;
  SELECT e INTO en FROM jsonb_array_elements(d.metadata) e WHERE e->>'locale'='en';
  IF en IS NULL OR en->'category_id'='null'::jsonb OR d.playback_url IS NULL OR NOT public.preparation_valid_url(d.playback_url) THEN RAISE EXCEPTION 'English category and public HTTPS playback URL required'; END IF;
  INSERT INTO public.videos(user_id,embed_url,title,description,category,tags,thumbnail_url,quality)
   VALUES(auth.uid(),d.playback_url,en->>'title',en->>'description',en->>'category_id',ARRAY(SELECT jsonb_array_elements_text(en->'tags')),d.thumbnail_url,coalesce(d.verified_quality,'Unknown')::public.video_quality) RETURNING id INTO vid;
  IF (SELECT status FROM public.videos WHERE id=vid)<>'pending' THEN RAISE EXCEPTION 'Submission must be pending'; END IF;
  UPDATE public.video_preparation_drafts SET video_id=vid,status='submitted',version=version+1,updated_at=now() WHERE id=d.id RETURNING * INTO d;
 ELSE RAISE EXCEPTION 'Unsupported preparation action'; END IF;
 RETURN to_jsonb(d);
END $$;
REVOKE ALL ON FUNCTION public.manage_video_preparation(text,jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.manage_video_preparation(text,jsonb) TO authenticated;