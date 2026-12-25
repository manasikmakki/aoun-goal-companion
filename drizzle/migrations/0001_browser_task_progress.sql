CREATE TABLE public.browser_task_progress (browser_key text NOT NULL, task_id integer NOT NULL, done integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(browser_key,task_id), CONSTRAINT valid_browser_task CHECK (task_id BETWEEN 1 AND 4), CONSTRAINT valid_browser_done CHECK (done BETWEEN 0 AND 5));
GRANT ALL ON public.browser_task_progress TO service_role;
ALTER TABLE public.browser_task_progress ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.advance_browser_task(p_browser_key text,p_task_id integer,p_expected_done integer) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE base_done integer; step_count integer; result integer;
BEGIN
IF p_task_id = 1 THEN base_done := 3; step_count := 5; ELSIF p_task_id = 2 THEN base_done := 1; step_count := 4; ELSIF p_task_id IN (3,4) THEN base_done := 0; step_count := 4; ELSE RAISE EXCEPTION 'Invalid starter task'; END IF;
IF length(p_browser_key) <> 64 OR p_browser_key !~ '^[a-f0-9]+$' THEN RAISE EXCEPTION 'Invalid browser identity'; END IF;
INSERT INTO public.browser_task_progress(browser_key,task_id,done) VALUES(p_browser_key,p_task_id,CASE WHEN p_expected_done=base_done THEN least(base_done+1,step_count) ELSE base_done END)
ON CONFLICT(browser_key,task_id) DO UPDATE SET done=CASE WHEN browser_task_progress.done=p_expected_done THEN least(browser_task_progress.done+1,step_count) ELSE browser_task_progress.done END,updated_at=now() RETURNING done INTO result;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.advance_browser_task(text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.advance_browser_task(text,integer,integer) TO service_role;