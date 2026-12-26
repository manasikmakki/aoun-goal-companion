CREATE TABLE public.account_task_progress (user_id uuid NOT NULL DEFAULT auth.uid(), task_id integer NOT NULL, done integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,task_id), CONSTRAINT valid_account_task_id CHECK (task_id BETWEEN 1 AND 4), CONSTRAINT valid_account_task_done CHECK (done >= 0 AND done <= CASE WHEN task_id=1 THEN 5 ELSE 4 END));
GRANT SELECT,INSERT,UPDATE ON public.account_task_progress TO authenticated;
GRANT ALL ON public.account_task_progress TO service_role;
ALTER TABLE public.account_task_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read starter progress" ON public.account_task_progress FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE POLICY "Owners insert starter progress" ON public.account_task_progress FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()));
CREATE POLICY "Owners update starter progress" ON public.account_task_progress FOR UPDATE TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()));
CREATE FUNCTION public.advance_account_task(p_task_id integer,p_expected_done integer) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE owner_id uuid; base_done integer; step_count integer; result integer;
BEGIN
owner_id := auth.uid(); IF owner_id IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
IF p_task_id=1 THEN base_done:=3;step_count:=5; ELSIF p_task_id=2 THEN base_done:=1;step_count:=4; ELSIF p_task_id IN (3,4) THEN base_done:=0;step_count:=4; ELSE RAISE EXCEPTION 'Invalid starter task'; END IF;
IF p_expected_done < 0 OR p_expected_done > step_count THEN RAISE EXCEPTION 'Invalid progress'; END IF;
INSERT INTO public.account_task_progress(user_id,task_id,done) VALUES(owner_id,p_task_id,CASE WHEN p_expected_done=base_done THEN least(base_done+1,step_count) ELSE base_done END)
ON CONFLICT(user_id,task_id) DO UPDATE SET done=CASE WHEN account_task_progress.done=p_expected_done THEN least(account_task_progress.done+1,step_count) ELSE account_task_progress.done END,updated_at=now() RETURNING done INTO result;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.advance_account_task(integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.advance_account_task(integer,integer) TO authenticated,service_role;