#!/usr/bin/env bash
set -euo pipefail
# Completely isolated local PostgreSQL. Never uses Cloud credentials or auth accounts.
if ! command -v postgres >/dev/null 2>&1; then
  if ! command -v docker >/dev/null 2>&1; then
    echo "PostgreSQL is required for this test (install PostgreSQL or Docker)." >&2
    exit 1
  fi
  docker run --rm --network none -v "$PWD:/workspace:ro" -w /workspace postgres:16 \
    bash scripts/test-task-privacy.sh
  exit
fi
pgbin=$(dirname "$(readlink -f "$(command -v postgres)")")
work=$(mktemp -d /tmp/aoun-privacy.XXXXXX)
chmod 755 "$work"
mkdir "$work/data" "$work/socket"
chown -R nobody:nogroup "$work" 2>/dev/null || chown -R nobody:nobody "$work"
cleanup() { runuser -u nobody -- "$pgbin/pg_ctl" -D "$work/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT
runuser -u nobody -- "$pgbin/initdb" -D "$work/data" --auth=trust --no-locale >/dev/null
runuser -u nobody -- "$pgbin/pg_ctl" -D "$work/data" -l "$work/server.log" -o "-k $work/socket -p 55439 -h ''" -w start >/dev/null
sql() { psql -X -h "$work/socket" -p 55439 -U nobody -d postgres -v ON_ERROR_STOP=1 "$@"; }
sql >/dev/null <<'SQL'
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
SQL
for migration in drizzle/migrations/0000_create_private_tasks.sql drizzle/migrations/0001_browser_task_progress.sql drizzle/migrations/0002_account_starter_progress.sql; do sql -f "$migration" >/dev/null; done
sql <<'SQL'
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
DO $$ BEGIN
IF public.advance_account_task(4,0) <> 1 THEN RAISE EXCEPTION 'First completion failed'; END IF;
IF public.advance_account_task(4,0) <> 1 THEN RAISE EXCEPTION 'Duplicate retry advanced twice'; END IF;
IF public.advance_account_task(4,1) <> 2 THEN RAISE EXCEPTION 'Second completion failed'; END IF;
END $$;
INSERT INTO public.tasks(user_id,title,title_ar,steps,steps_ar,source_key) VALUES(auth.uid(),'Isolated task A','مهمة معزولة',ARRAY['Step 1','Step 2'],ARRAY['خطوة ١','خطوة ٢'],'isolated-a');
SELECT set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',false);
DO $$ BEGIN
IF (SELECT count(*) FROM public.account_task_progress) <> 0 THEN RAISE EXCEPTION 'Account B read A progress'; END IF;
IF (SELECT count(*) FROM public.tasks) <> 0 THEN RAISE EXCEPTION 'Account B read A tasks'; END IF;
UPDATE public.tasks SET done=2 WHERE source_key='isolated-a';
IF FOUND THEN RAISE EXCEPTION 'Account B updated A task'; END IF;
DELETE FROM public.tasks WHERE source_key='isolated-a';
IF FOUND THEN RAISE EXCEPTION 'Account B deleted A task'; END IF;
UPDATE public.account_task_progress SET done=4 WHERE user_id='10000000-0000-4000-8000-000000000001';
IF FOUND THEN RAISE EXCEPTION 'Account B updated A progress'; END IF;
BEGIN
INSERT INTO public.account_task_progress(user_id,task_id,done) VALUES('10000000-0000-4000-8000-000000000001',3,1);
RAISE EXCEPTION 'Forged owner insert accepted';
EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN
INSERT INTO public.tasks(user_id,title,title_ar,steps,steps_ar,source_key) VALUES('10000000-0000-4000-8000-000000000001','Forged','مزورة',ARRAY['Step'],ARRAY['خطوة'],'forged');
RAISE EXCEPTION 'Forged task insert accepted';
EXCEPTION WHEN insufficient_privilege THEN NULL; END;
IF public.advance_account_task(4,0) <> 1 THEN RAISE EXCEPTION 'B own completion failed'; END IF;
END $$;
RESET ROLE;
SQL
# A different connection stands in for another authenticated device.
sql <<'SQL'
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
DO $$ BEGIN
IF (SELECT done FROM public.account_task_progress WHERE task_id=4) <> 2 THEN RAISE EXCEPTION 'Returning device did not restore A progress'; END IF;
IF (SELECT count(*) FROM public.tasks WHERE source_key='isolated-a') <> 1 THEN RAISE EXCEPTION 'A task missing'; END IF;
IF public.advance_account_task(4,2) <> 3 THEN RAISE EXCEPTION 'Third completion failed'; END IF;
IF public.advance_account_task(4,3) <> 4 THEN RAISE EXCEPTION 'Final completion failed'; END IF;
IF public.advance_account_task(4,4) <> 4 THEN RAISE EXCEPTION 'Completion exceeded 100 percent'; END IF;
BEGIN PERFORM public.advance_account_task(4,5); RAISE EXCEPTION 'Invalid progress accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='Invalid progress accepted' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
SET ROLE anon;
DO $$ BEGIN
BEGIN PERFORM count(*) FROM public.tasks; RAISE EXCEPTION 'Anonymous task read accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM count(*) FROM public.account_task_progress; RAISE EXCEPTION 'Anonymous progress read accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM public.advance_account_task(1,3); RAISE EXCEPTION 'Anonymous advancement accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM count(*) FROM public.browser_task_progress; RAISE EXCEPTION 'Anonymous guest-data read accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN
IF public.advance_browser_task(repeat('a',64),4,0) <> 1 THEN RAISE EXCEPTION 'Guest completion failed'; END IF;
IF public.advance_browser_task(repeat('a',64),4,0) <> 1 THEN RAISE EXCEPTION 'Guest retry duplicated'; END IF;
IF public.advance_browser_task(repeat('b',64),4,0) <> 1 THEN RAISE EXCEPTION 'Second guest failed'; END IF;
IF (SELECT count(*) FROM public.browser_task_progress) <> 2 THEN RAISE EXCEPTION 'Guest records not separate'; END IF;
END $$;
SQL
echo "ISOLATED PRIVACY CHECKS PASSED: ownership, forged owners, anonymous denial, cross-connection restore, bounded atomic progress, guest separation"
