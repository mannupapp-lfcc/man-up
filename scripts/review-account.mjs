// App store review account: a separate, fictional church ("Sample Church") with
// its own ministry, one small group, a few made-up men, and a login for Apple and
// Google reviewers. It shares no rows with Love First (its own organization and
// ministry, so RLS keeps the two apart) and is not listed at signup (no
// open_signup), so no real man can join it by accident. No PCO group and no
// score_config, so the nightly sync and the Sunday scoring job skip it.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/review-account.mjs            create, or reset to fresh
//   node --env-file=.env scripts/review-account.mjs --remove   delete all of it
//   add --dry-run to either to run it and roll back
// Password: REVIEW_PASSWORD if set, otherwise a new random one is printed.
//
// Marker: every row here uses a uuid starting with ad00 (not 5eed), so
// pnpm db:unseed leaves it alone and this script removes only its own rows.
// Photos the reviewer uploads stay in storage after --remove (SQL cannot delete
// storage objects); delete the folder ad000000-0000-4000-8000-000000000002/ in the
// chat-images bucket from the Supabase dashboard if you want them gone.

import { randomBytes } from "node:crypto";
import { connect } from "./db.mjs";

const ORG = "ad000000-0000-4000-8000-000000000001";
const MINISTRY = "ad000000-0000-4000-8000-000000000002";
const GROUP = "ad000000-0000-4000-8000-000000000003";
const EMAIL = "appreview@manup.test";

const REMOVE_SQL = `
do $$
declare
  m constant uuid := '${MINISTRY}';
  t record;
  pass int;
  left_over int;
begin
  -- Every table with a ministry_id, in whatever order foreign keys allow.
  for pass in 1..12 loop
    left_over := 0;
    for t in
      select c.table_name from information_schema.columns c
      join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name
      where c.table_schema = 'public' and c.column_name = 'ministry_id' and tb.table_type = 'BASE TABLE'
    loop
      begin
        execute format('delete from public.%I where ministry_id = $1', t.table_name) using m;
      exception when foreign_key_violation then
        left_over := left_over + 1;
      end;
    end loop;
    exit when left_over = 0;
  end loop;
  if left_over > 0 then
    raise exception 'Could not clear the review ministry (% tables still referenced)', left_over;
  end if;

  delete from auth.users where id::text like 'ad00%';   -- profiles go with them
  delete from ministries where id = m;
  delete from organizations where id = '${ORG}';
end $$;`;

const CREATE_SQL = `
do $$
declare
  org constant uuid := '${ORG}';
  m   constant uuid := '${MINISTRY}';
  grp constant uuid := '${GROUP}';
  u   record;
  pw  text;
begin
  insert into organizations (id, name) values (org, 'Sample Church');
  insert into ministries (id, organization_id, name, ministry_key)
  values (m, org, 'Sample Men''s Ministry', 'app-review');
  insert into ministry_config (ministry_id, key, value) values (m, 'attendance_source', '"in_app"');

  insert into groups (id, ministry_id, name, status, meeting_day, meeting_time)
  values (grp, m, 'Tuesday Night Group', 'active', 'Tuesday', '19:00');

  create temp table _people (n int, name text, email text, role ministry_role, leads boolean) on commit drop;
  insert into _people values
    (1, 'App Reviewer',   '${EMAIL}',              'admin',     true),
    (2, 'Sample Leader',  'sample.leader@manup.test', 'co_leader', true),
    (3, 'Sample Member A', 'sample.a@manup.test',   'member',    false),
    (4, 'Sample Member B', 'sample.b@manup.test',   'member',    false);

  for u in select * from _people order by n loop
    -- Only the reviewer can sign in; the others get a random password nobody knows.
    pw := extensions.crypt(case when u.n = 1 then current_setting('review.password')
                                else encode(extensions.gen_random_bytes(24), 'hex') end,
                           extensions.gen_salt('bf'));
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', ('ad000001-0000-4000-8000-' || lpad(u.n::text, 12, '0'))::uuid,
      'authenticated', 'authenticated', u.email, pw, now(), '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', u.name), now(), now(), '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    select id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), 'email', now(), now(), now()
    from auth.users where email = u.email;

    insert into profiles (id, organization_id, full_name, email)
    select id, org, u.name, u.email from auth.users where email = u.email;
    insert into ministry_members (ministry_id, profile_id, role)
    select m, id, u.role from auth.users where email = u.email;
    insert into group_members (ministry_id, group_id, profile_id, is_group_leader)
    select m, grp, id, u.leads from auth.users where email = u.email;
  end loop;

  -- Next 4 weeks of meetings, as the nightly job would (it runs as the service role).
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform generate_meetings(m);
  perform set_config('request.jwt.claims', '', true);

  -- A little conversation so the chats are not empty.
  insert into group_messages (ministry_id, group_id, profile_id, body, created_at) values
    (m, grp, 'ad000001-0000-4000-8000-000000000002', 'Welcome to the group. We meet Tuesdays at 7.', now() - interval '2 days'),
    (m, grp, 'ad000001-0000-4000-8000-000000000003', 'Glad to be here. See everyone Tuesday.', now() - interval '1 day');
  insert into ministry_messages (ministry_id, profile_id, body, created_at) values
    (m, 'ad000001-0000-4000-8000-000000000002', 'Men''s breakfast is this Saturday at 9.', now() - interval '3 days');
  insert into leader_messages (ministry_id, profile_id, body, created_at) values
    (m, 'ad000001-0000-4000-8000-000000000002', 'Leaders, please mark attendance after each meeting.', now() - interval '1 day');
end $$;`;

const remove = process.argv.includes("--remove");
const dryRun = process.argv.includes("--dry-run");
const password = process.env.REVIEW_PASSWORD ?? `Review-${randomBytes(6).toString("hex")}`;

const client = await connect();
try {
  await client.query("begin");
  // Push rows queued by the sample messages would go nowhere (no devices), but
  // keep the outbox clean: nothing is sent for this tenant's setup.
  await client.query(REMOVE_SQL);
  if (!remove) {
    await client.query("select set_config('review.password', $1, true)", [password]);
    await client.query(CREATE_SQL);
    await client.query("delete from push_outbox where ministry_id = $1", [MINISTRY]);
  }
  if (dryRun) {
    const { rows } = await client.query(
      "select (select count(*) from ministry_members where ministry_id = $1) as members, (select count(*) from meetings where ministry_id = $1) as meetings",
      [MINISTRY]);
    await client.query("rollback");
    console.log("dry run, rolled back:", rows[0]);
  } else await client.query("commit");
  if (dryRun) {
    // nothing kept
  } else if (remove) console.log("Review church removed.");
  else console.log(`Review church ready.\n  email:    ${EMAIL}\n  password: ${password}`);
} catch (err) {
  await client.query("rollback");
  console.error(`rolled back: ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
