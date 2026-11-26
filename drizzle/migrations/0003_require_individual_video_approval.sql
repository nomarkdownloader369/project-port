CREATE OR REPLACE FUNCTION public.approve_videos(_video_ids uuid[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') OR coalesce(auth.role(), '') <> 'authenticated' THEN
    RAISE EXCEPTION 'Only an administrator can approve and publish videos' USING ERRCODE = '42501';
  END IF;
  IF coalesce(cardinality(_video_ids), 0) <> 1 OR _video_ids[1] IS NULL THEN
    RAISE EXCEPTION 'Each video requires individual administrator approval' USING ERRCODE = '22023';
  END IF;
  PERFORM set_config('javwave.admin_approval', 'on', true);
  UPDATE public.videos SET status = 'approved', rejection_reason = NULL
    WHERE id = _video_ids[1] AND status <> 'approved';
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM set_config('javwave.admin_approval', 'off', true);
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.approve_videos(uuid[]) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.approve_videos(uuid[]) TO authenticated;