CREATE FUNCTION public.claim_video_preparation(_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.video_preparation_drafts; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR coalesce(auth.role(),'')<>'authenticated' OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('javwave.file.' || (_payload->>'file_id')));
 SELECT * INTO d FROM public.video_preparation_drafts WHERE cloudfam_file_id=(_payload->>'file_id')::bigint;
 IF d.id IS NOT NULL AND (d.video_id IS NOT NULL OR NOT coalesce((_payload->>'confirmed')::boolean,false)) THEN RETURN jsonb_build_object('draft',to_jsonb(d),'claimed',false); END IF;
 result := public.manage_video_preparation('claim',_payload);
 RETURN jsonb_build_object('draft',result,'claimed',true);
END $$;
REVOKE ALL ON FUNCTION public.claim_video_preparation(jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.claim_video_preparation(jsonb) TO authenticated;