-- Run with a privileged test connection. All changes roll back inside the exception block.
DO $test$
DECLARE u uuid; v uuid := gen_random_uuid(); blocked boolean;
BEGIN
 BEGIN
  SELECT user_id INTO u FROM public.user_roles WHERE role='admin' LIMIT 1;
  IF u IS NULL THEN RAISE EXCEPTION 'An existing administrator is required'; END IF;
  INSERT INTO public.videos(id,user_id,embed_url,title,category)
  VALUES(v,u,'https://example.invalid/player','Publishing authorization test','test');
  PERFORM set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated')::text,true);
  SET LOCAL ROLE authenticated;
  blocked:=false;
  BEGIN UPDATE public.videos SET status='approved' WHERE id=v;
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Direct administrator publication bypassed action'; END IF;
  blocked:=false;
  BEGIN PERFORM public.approve_videos(ARRAY[v,v]);
  EXCEPTION WHEN invalid_parameter_value THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Bulk approval permitted'; END IF;
  IF public.approve_videos(ARRAY[v])<>1 THEN RAISE EXCEPTION 'Individual approval failed'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.videos WHERE id=v AND status='approved' AND approved_by=u AND approved_at IS NOT NULL)
  THEN RAISE EXCEPTION 'Approval attribution missing'; END IF;
  blocked:=false;
  BEGIN UPDATE public.videos SET approved_at=now()-interval '1 day' WHERE id=v;
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Approval attribution tampering permitted'; END IF;
  UPDATE public.videos SET status='pending' WHERE id=v;
  RESET ROLE;
  DELETE FROM public.user_roles WHERE user_id=u AND role='admin';
  INSERT INTO public.user_roles(user_id,role) VALUES(u,'moderator') ON CONFLICT DO NOTHING;
  SET LOCAL ROLE authenticated;
  blocked:=false;
  BEGIN PERFORM public.approve_videos(ARRAY[v]);
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Moderator publication permitted'; END IF;
  blocked:=false;
  BEGIN UPDATE public.videos SET status='approved' WHERE id=v;
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Moderator direct publication permitted'; END IF;
  UPDATE public.videos SET status='under_review' WHERE id=v;
  IF NOT EXISTS(SELECT 1 FROM public.videos WHERE id=v AND status='under_review' AND approved_at IS NULL AND approved_by IS NULL)
  THEN RAISE EXCEPTION 'Review workflow failed'; END IF;
  UPDATE public.videos SET status='rejected',rejection_reason='Test rejection' WHERE id=v;
  IF NOT EXISTS(SELECT 1 FROM public.videos WHERE id=v AND status='rejected' AND rejection_reason='Test rejection')
  THEN RAISE EXCEPTION 'Rejection workflow failed'; END IF;
  RESET ROLE;
  DELETE FROM public.user_roles WHERE user_id=u AND role='moderator';
  SET LOCAL ROLE authenticated;
  blocked:=false;
  BEGIN PERFORM public.approve_videos(ARRAY[v]);
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Member publication permitted'; END IF;
  RESET ROLE;
  SET LOCAL ROLE anon;
  blocked:=false;
  BEGIN PERFORM public.approve_videos(ARRAY[v]);
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Anonymous publication permitted'; END IF;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  SET LOCAL ROLE service_role;
  blocked:=false;
  BEGIN UPDATE public.videos SET status='approved' WHERE id=v;
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Background publication permitted'; END IF;
  blocked:=false;
  BEGIN PERFORM public.approve_videos(ARRAY[v]);
  EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'Background approval action permitted'; END IF;
  RESET ROLE;
  RAISE EXCEPTION 'SAFETY_TESTS_PASSED_ROLLBACK' USING ERRCODE='P0002';
 EXCEPTION WHEN no_data_found THEN
  IF SQLERRM<>'SAFETY_TESTS_PASSED_ROLLBACK' THEN RAISE; END IF;
 END;
END $test$;