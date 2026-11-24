ALTER TABLE public.videos ADD COLUMN approved_by uuid, ADD COLUMN approved_at timestamptz;

CREATE OR REPLACE FUNCTION public.videos_guard_approval()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE via_action boolean := coalesce(current_setting('javwave.admin_approval', true), '') = 'on';
BEGIN
  IF new.status = 'approved' AND old.status IS DISTINCT FROM 'approved' THEN
    IF NOT via_action OR auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
      RAISE EXCEPTION 'Only an administrator can approve and publish videos' USING ERRCODE = '42501';
    END IF;
    new.approved_by := auth.uid();
    new.approved_at := now();
  ELSIF new.status <> 'approved' THEN
    new.approved_by := NULL;
    new.approved_at := NULL;
  ELSIF new.approved_by IS DISTINCT FROM old.approved_by OR new.approved_at IS DISTINCT FROM old.approved_at THEN
    RAISE EXCEPTION 'Approval records cannot be edited' USING ERRCODE = '42501';
  END IF;
  RETURN new;
END $$;

CREATE TRIGGER videos_guard_approval BEFORE UPDATE ON public.videos
FOR EACH ROW EXECUTE FUNCTION public.videos_guard_approval();

CREATE OR REPLACE FUNCTION public.videos_guard_insert_approval()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN new.approved_by := NULL; new.approved_at := NULL; RETURN new; END $$;

CREATE TRIGGER videos_guard_insert_approval BEFORE INSERT ON public.videos
FOR EACH ROW EXECUTE FUNCTION public.videos_guard_insert_approval();

CREATE OR REPLACE FUNCTION public.approve_videos(_video_ids uuid[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only an administrator can approve and publish videos' USING ERRCODE = '42501';
  END IF;
  PERFORM set_config('javwave.admin_approval', 'on', true);
  UPDATE public.videos SET status = 'approved', rejection_reason = NULL
    WHERE id = ANY(_video_ids) AND status <> 'approved';
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM set_config('javwave.admin_approval', 'off', true);
  RETURN n;
END $$;

REVOKE ALL ON FUNCTION public.approve_videos(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_videos(uuid[]) TO authenticated;