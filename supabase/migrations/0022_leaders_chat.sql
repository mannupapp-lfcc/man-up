-- ============================================================
-- Man Up - Leaders chat (0022_leaders_chat.sql).
-- Kevin reviews every policy and function here before push.
--
-- One chat for the men who lead in the ministry: role co_leader, leader, or admin
-- (fn_is_leader). Signed off by Kevin 2026-12-04: by ministry role, not by leading a
-- group, and admins are in it. A man moved back to member loses the room at once,
-- history included.
--
--   leader_messages            leaders read and post (as themselves); blocked men
--                              hidden; he deletes his own. A post pushes every other
--                              current leader who has not blocked the author.
--   leader_message_reactions   same as 0021, for this room.
--   report_target              gains 'leader_message'; reports and resolve_report
--                              cover it like the other chats.
--   push_kind                  gains 'leader_message'.
--   notification_settings      gains leaders_chat (default on: a small room).
--
-- Overseers get nothing new here: an overseer is an admin, so he is simply in the
-- room. Posts never reach scoring, a dashboard, or a report (Non-negotiable 2); the
-- push carries only the author's first name and the text, read at send time.
-- ============================================================

-- ---------- report_target gains 'leader_message' ----------
-- Rebuilt rather than ALTER TYPE ... ADD VALUE (same reason as 0011: pnpm test:db
-- applies pending migrations and runs the tests in one transaction). The policies
-- and function that depend on the type are dropped and recreated unchanged, except
-- the new branch in the report insert policy.
alter type report_target rename to report_target_0011;
create type report_target as enum ('group_message', 'prayer_request', 'prayer_comment', 'ministry_message', 'leader_message');

drop policy "content_reports: report what you can see" on content_reports;
drop policy "group_messages: admins read open reports" on group_messages;
drop policy "prayer_requests: admins read open reports" on prayer_requests;
drop policy "prayer_interactions: admins read open reports" on prayer_interactions;
drop function fn_open_report(report_target_0011, uuid);

alter table content_reports
  alter column target_type type report_target using target_type::text::report_target;
drop type report_target_0011;

create or replace function fn_open_report(p_type report_target, p_target uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from content_reports
                 where target_type = p_type and target_id = p_target and status = 'open')
$$;

create policy "group_messages: admins read open reports" on group_messages
  for select to authenticated
  using (fn_is_admin(ministry_id) and fn_open_report('group_message', id));
create policy "prayer_requests: admins read open reports" on prayer_requests
  for select to authenticated
  using (fn_is_admin(ministry_id) and fn_open_report('prayer_request', id));
create policy "prayer_interactions: admins read open reports" on prayer_interactions
  for select to authenticated
  using (fn_is_admin(ministry_id) and fn_open_report('prayer_comment', id));

-- ---------- push_kind gains 'leader_message' ----------
-- Rebuilt for the same reason. No policy depends on it.
alter type push_kind rename to push_kind_0016;
create type push_kind as enum (
  'group_message', 'ministry_mention', 'ministry_post', 'ministry_message', 'leader_message',
  'meeting_reminder', 'attendance_prompt', 'weekly_questions', 'checkin_prompt', 'leader_digest'
);
alter table push_outbox alter column kind type push_kind using kind::text::push_kind;
drop type push_kind_0016;

alter table notification_settings add column leaders_chat boolean not null default true;

-- ---------- Leaders chat ----------
create table leader_messages (
  id uuid primary key default gen_random_uuid(),
  ministry_id uuid not null references ministries(id),
  profile_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table leader_messages enable row level security;
create index on leader_messages (ministry_id, created_at desc);
create index on leader_messages (profile_id);

-- Every current leader, co-leader, and admin of the ministry reads it. A man he has
-- blocked disappears for him. An admin reading a reported message needs no extra
-- policy: every admin is already in the room.
create policy "leader_messages: leaders read" on leader_messages
  for select to authenticated
  using (fn_is_leader(ministry_id)
         and (profile_id = auth.uid() or not fn_has_blocked(profile_id)));
create policy "leader_messages: leaders post own" on leader_messages
  for insert to authenticated
  with check (profile_id = auth.uid() and fn_is_leader(ministry_id));
create policy "leader_messages: delete own" on leader_messages
  for delete to authenticated
  using (profile_id = auth.uid() and fn_is_leader(ministry_id));
-- No update policy: a message is deleted, never edited.

-- ---------- Reactions (same shape as 0021) ----------
create table leader_message_reactions (
  id uuid primary key default gen_random_uuid(),
  ministry_id uuid not null references ministries(id),
  message_id uuid not null references leader_messages(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  reaction message_reaction not null,
  created_at timestamptz not null default now(),
  unique (message_id, profile_id, reaction)
);
alter table leader_message_reactions enable row level security;
create index on leader_message_reactions (ministry_id, message_id);
create index on leader_message_reactions (profile_id);

-- Scope comes from the message, so a client cannot file a reaction under another
-- ministry. Definer so it finds the message whatever the caller can read; the insert
-- policy still requires the caller to see the message himself.
create or replace function fn_leader_reaction_scope()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select m.ministry_id into new.ministry_id
  from leader_messages m where m.id = new.message_id;
  if new.ministry_id is null then
    raise exception 'That message is gone.' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger leader_message_reactions_scope
  before insert on leader_message_reactions
  for each row execute function fn_leader_reaction_scope();

create policy "leader_message_reactions: leaders read" on leader_message_reactions
  for select to authenticated
  using (fn_is_leader(ministry_id)
         and (profile_id = auth.uid() or not fn_has_blocked(profile_id)));
create policy "leader_message_reactions: leaders react" on leader_message_reactions
  for insert to authenticated
  with check (profile_id = auth.uid()
              and fn_is_leader(ministry_id)
              and exists (select 1 from leader_messages m where m.id = leader_message_reactions.message_id));
create policy "leader_message_reactions: remove own" on leader_message_reactions
  for delete to authenticated
  using (profile_id = auth.uid());

-- ---------- Push ----------
-- Every other current leader, co-leader, and admin, except anyone who blocked the
-- author. The row carries no text: the sender reads the message at send time, so a
-- deleted message is never pushed. Muted by notification_settings.leaders_chat.
create or replace function fn_queue_leader_message_push()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into push_outbox (ministry_id, profile_id, kind, ref_id, dedupe_key)
  select new.ministry_id, mm.profile_id, 'leader_message', new.id, 'leader_message:' || new.id
  from ministry_members mm
  where mm.ministry_id = new.ministry_id and mm.left_at is null
    and mm.role in ('co_leader', 'leader', 'admin')
    and mm.profile_id <> new.profile_id
    and not exists (select 1 from user_blocks b
                    where b.ministry_id = new.ministry_id and b.blocker_id = mm.profile_id
                      and b.blocked_id = new.profile_id)
  on conflict (profile_id, dedupe_key) do nothing;
  return new;
end $$;

create trigger leader_messages_queue_push after insert on leader_messages
  for each row execute function fn_queue_leader_message_push();

-- ---------- Reports cover the leaders chat ----------
-- A man can report only something he can see: the subqueries run under his own RLS.
create policy "content_reports: report what you can see" on content_reports
  for insert to authenticated
  with check (
    reporter_id = auth.uid() and status = 'open' and reviewed_by is null
    and fn_ministry_role(ministry_id) is not null
    and case target_type
      when 'group_message' then exists (select 1 from group_messages m
        where m.id = content_reports.target_id and m.ministry_id = content_reports.ministry_id)
      when 'prayer_request' then exists (select 1 from prayer_requests p
        where p.id = content_reports.target_id and p.ministry_id = content_reports.ministry_id)
      when 'prayer_comment' then exists (select 1 from prayer_interactions i
        where i.id = content_reports.target_id and i.ministry_id = content_reports.ministry_id and i.kind = 'comment')
      when 'ministry_message' then exists (select 1 from ministry_messages mm
        where mm.id = content_reports.target_id and mm.ministry_id = content_reports.ministry_id)
      when 'leader_message' then exists (select 1 from leader_messages lm
        where lm.id = content_reports.target_id and lm.ministry_id = content_reports.ministry_id)
    end);

create or replace function resolve_report(p_report uuid, p_remove boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v content_reports%rowtype;
begin
  select * into v from content_reports where id = p_report for update;
  if not found or not fn_is_admin(v.ministry_id) then
    raise exception 'Only a ministry admin can resolve this report.' using errcode = '42501';
  end if;

  if p_remove then
    if v.target_type = 'group_message' then
      delete from group_messages where id = v.target_id and ministry_id = v.ministry_id;
    elsif v.target_type = 'ministry_message' then
      delete from ministry_messages where id = v.target_id and ministry_id = v.ministry_id;
    elsif v.target_type = 'leader_message' then
      delete from leader_messages where id = v.target_id and ministry_id = v.ministry_id;
    elsif v.target_type = 'prayer_comment' then
      delete from prayer_interactions where id = v.target_id and ministry_id = v.ministry_id;
    else
      delete from prayer_interactions where prayer_request_id = v.target_id and ministry_id = v.ministry_id;
      delete from prayer_requests where id = v.target_id and ministry_id = v.ministry_id;
    end if;
  end if;

  -- Every open report on the same item is resolved together.
  update content_reports
  set status = case when p_remove then 'actioned' else 'reviewed' end::report_status,
      reviewed_by = auth.uid(), reviewed_at = now()
  where target_type = v.target_type and target_id = v.target_id and status = 'open';
end $$;

-- ---------- Realtime (RLS applies to subscribers) ----------
alter publication supabase_realtime add table leader_messages;
alter publication supabase_realtime add table leader_message_reactions;

-- ---------- Grants ----------
revoke all on leader_messages, leader_message_reactions from anon;
revoke update on leader_messages, leader_message_reactions from authenticated;
revoke execute on function fn_open_report(report_target, uuid)       from public, anon;
revoke execute on function fn_leader_reaction_scope()                from public, anon, authenticated;
revoke execute on function fn_queue_leader_message_push()            from public, anon, authenticated;
