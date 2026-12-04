-- ============================================================
-- Man Up - Photos in chat (0023_chat_images.sql).
-- Kevin reviews every policy and function here before push.
--
-- A man can send one photo with a message (or a photo alone) in his group chat, the
-- ministry chat, and the leaders chat. Signed off by Kevin 2026-12-04: one photo
-- per message; camera or library; overseers see group chat photos as they already
-- see group chat (0020).
--
--   storage bucket chat-images   private; JPEG only, 5 MB cap. The app always
--                                shrinks and re-encodes to JPEG well under that.
--                                Path: {ministry_id}/{room}/{scope_id}/{profile_id}/{uuid}.jpg
--                                room = group | ministry | leaders; scope_id is the
--                                group id, or the ministry id for the other two.
--   storage policies             upload: only into a room he can post in, only under
--                                his own id. read: only while he can read a message
--                                that carries the photo (checked under his own RLS,
--                                so blocks, overseers, and open reports carry over),
--                                plus his own uploads. No client update or delete.
--   image_path                   on group_messages, ministry_messages, leader_messages;
--                                checked by a trigger: must be his own upload, in the
--                                folder of this exact room. One message per photo.
--   body                         may be empty when there is a photo; 2000 chars max
--                                in all three rooms.
--   post_ministry_message        gains p_image_path.
--   chat_image_deletions         a message that goes (deleted, removed by a report,
--                                his account deleted) queues its photo. Supabase does
--                                not allow deleting storage objects from SQL, so the
--                                Inngest job chatImageCleanup removes them through the
--                                Storage API, along with uploads never posted (1 day).
--                                No client access.
--
-- Photos never reach scoring, a dashboard, or a push (the push says "sent a photo").
-- Nothing leaves this Supabase project (Non-negotiables 1 and 2).
-- ============================================================

-- ---------- Bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-images', 'chat-images', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ---------- Messages carry one photo ----------
alter table group_messages    add column image_path text;
alter table ministry_messages add column image_path text;
alter table leader_messages   add column image_path text;
create unique index group_messages_image_path_key    on group_messages (image_path)    where image_path is not null;
create unique index ministry_messages_image_path_key on ministry_messages (image_path) where image_path is not null;
create unique index leader_messages_image_path_key   on leader_messages (image_path)   where image_path is not null;

-- Text, a photo, or both. 2000 characters in every room (group chat had no cap).
alter table group_messages add constraint group_messages_body_check
  check (length(body) <= 2000 and (length(btrim(body)) >= 1 or image_path is not null));
alter table ministry_messages drop constraint ministry_messages_body_check;
alter table ministry_messages add constraint ministry_messages_body_check
  check (length(body) <= 2000 and (length(btrim(body)) >= 1 or image_path is not null));
alter table leader_messages drop constraint leader_messages_body_check;
alter table leader_messages add constraint leader_messages_body_check
  check (length(body) <= 2000 and (length(btrim(body)) >= 1 or image_path is not null));

-- ---------- Where a photo may be uploaded ----------
-- True when the caller may upload this object name: five parts, his own id in the
-- fourth, a uuid .jpg file name, in a room he can post in. Overseers fail the group
-- check (fn_in_group), so they read but never upload.
create or replace function fn_can_upload_chat_image(p_name text)
returns boolean
language plpgsql stable set search_path = public as $$
declare
  v_uuid constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  v_parts text[] := string_to_array(p_name, '/');
  v_ministry uuid;
  v_scope uuid;
begin
  if auth.uid() is null or cardinality(v_parts) <> 5
     or v_parts[1] !~ v_uuid or v_parts[3] !~ v_uuid
     or v_parts[4] <> auth.uid()::text
     or v_parts[5] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
    return false;
  end if;
  v_ministry := v_parts[1]::uuid;
  v_scope := v_parts[3]::uuid;
  return case v_parts[2]
    when 'group'    then fn_in_group(v_ministry, v_scope)
    when 'ministry' then v_scope = v_ministry and fn_ministry_role(v_ministry) is not null
    when 'leaders'  then v_scope = v_ministry and fn_is_leader(v_ministry)
    else false
  end;
end $$;

-- ---------- A message's photo must be his, from this exact room ----------
-- tg_argv[0] is the room. Definer so it can see storage.objects; it checks the
-- object exists and that he uploaded it, so nobody can attach a photo from another
-- group's folder or another man's upload.
create or replace function fn_check_chat_image()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_room text := tg_argv[0];
  v_scope text := case v_room when 'group' then to_jsonb(new) ->> 'group_id' else new.ministry_id::text end;
  v_prefix text;
begin
  if new.image_path is null then
    return new;
  end if;
  v_prefix := new.ministry_id || '/' || v_room || '/' || v_scope || '/' || new.profile_id || '/';
  if left(new.image_path, length(v_prefix)) <> v_prefix
     or substr(new.image_path, length(v_prefix) + 1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
    raise exception 'That photo does not belong to this chat.' using errcode = '42501';
  end if;
  if not exists (select 1 from storage.objects o
                 where o.bucket_id = 'chat-images' and o.name = new.image_path
                   and o.owner_id = new.profile_id::text) then
    raise exception 'That photo did not finish uploading. Try again.' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger group_messages_check_image before insert on group_messages
  for each row execute function fn_check_chat_image('group');
create trigger ministry_messages_check_image before insert on ministry_messages
  for each row execute function fn_check_chat_image('ministry');
create trigger leader_messages_check_image before insert on leader_messages
  for each row execute function fn_check_chat_image('leaders');

-- ---------- Storage policies ----------
create policy "chat-images: upload into a room he posts in" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat-images' and public.fn_can_upload_chat_image(name));

-- The message lookups run under the caller's own RLS on the chat tables: he sees a
-- photo exactly when he can see its message. His own uploads stay readable to him
-- until the cleanup job removes them.
create policy "chat-images: read with its message" on storage.objects
  for select to authenticated
  using (bucket_id = 'chat-images' and (
    owner_id = auth.uid()::text
    or ((storage.foldername(name))[2] = 'group'
        and exists (select 1 from public.group_messages m where m.image_path = storage.objects.name))
    or ((storage.foldername(name))[2] = 'ministry'
        and exists (select 1 from public.ministry_messages m where m.image_path = storage.objects.name))
    or ((storage.foldername(name))[2] = 'leaders'
        and exists (select 1 from public.leader_messages m where m.image_path = storage.objects.name))));
-- No update or delete policy: photos are never replaced, and removal is the job's.

-- ---------- Ministry chat posting takes a photo ----------
-- Same as 0016, plus p_image_path. Text may be empty when there is a photo. The
-- old signature is dropped so there is one function to call.
drop function post_ministry_message(uuid, text, uuid[]);
create or replace function post_ministry_message(p_ministry uuid, p_body text, p_mentions uuid[] default '{}', p_image_path text default null)
returns ministry_messages
language plpgsql security definer set search_path = public as $$
declare
  v_msg ministry_messages%rowtype;
  v_mentions uuid[];
  v_everyone boolean := coalesce(p_body, '') ~* '(^|[^[:alnum:]_@])@everyone([^[:alnum:]_]|$)';
begin
  if fn_ministry_role(p_ministry) is null then
    raise exception 'Only members of this ministry can post here.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_body, ''))) = 0 and p_image_path is null then
    raise exception 'Write a message first.' using errcode = '22023';
  end if;

  if v_everyone and not fn_is_leader(p_ministry) then
    raise exception 'Only admins and leaders can use @everyone.' using errcode = '42501';
  end if;

  select coalesce(array_agg(distinct mm.profile_id), '{}') into v_mentions
  from ministry_members mm
  where mm.ministry_id = p_ministry and mm.left_at is null
    and mm.profile_id = any (coalesce(p_mentions, '{}'))
    and mm.profile_id <> auth.uid();
  if cardinality(v_mentions) > 10 then
    raise exception 'Tag at most 10 men in one message.' using errcode = '22023';
  end if;

  -- fn_check_chat_image (trigger) verifies the photo is his, in this ministry's room.
  insert into ministry_messages (ministry_id, profile_id, body, mentions, image_path)
  values (p_ministry, auth.uid(), btrim(coalesce(p_body, '')), v_mentions, p_image_path)
  returning * into v_msg;

  insert into ministry_message_alerts (ministry_id, message_id, profile_id, kind)
  select p_ministry, v_msg.id, mm.profile_id,
         case when mm.profile_id = any (v_mentions) then 'mention' else 'leader_post' end::ministry_alert_kind
  from ministry_members mm
  where mm.ministry_id = p_ministry and mm.left_at is null
    and mm.profile_id <> auth.uid()
    and (mm.profile_id = any (v_mentions) or v_everyone)
    and not exists (select 1 from user_blocks b
                    where b.ministry_id = p_ministry and b.blocker_id = mm.profile_id
                      and b.blocked_id = auth.uid());

  -- Men who opted in hear about it as an ordinary message. The alerts above are
  -- already in the outbox under the same dedupe key, so they keep their kind.
  insert into push_outbox (ministry_id, profile_id, kind, ref_id, dedupe_key)
  select p_ministry, mm.profile_id, 'ministry_message', v_msg.id, 'ministry_message:' || v_msg.id
  from ministry_members mm
  join notification_settings ns on ns.ministry_id = mm.ministry_id and ns.profile_id = mm.profile_id
  where mm.ministry_id = p_ministry and mm.left_at is null
    and mm.profile_id <> auth.uid()
    and ns.ministry_chat
    and not exists (select 1 from user_blocks b
                    where b.ministry_id = p_ministry and b.blocker_id = mm.profile_id
                      and b.blocked_id = auth.uid())
  on conflict (profile_id, dedupe_key) do nothing;

  return v_msg;
end $$;

-- ---------- Removal queue ----------
create table chat_image_deletions (
  path text primary key,
  ministry_id uuid not null references ministries(id),
  queued_at timestamptz not null default now()
);
alter table chat_image_deletions enable row level security;
-- RLS on with no policies: signed-in users read and write nothing here.

create or replace function fn_queue_chat_image_deletion()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.image_path is not null then
    insert into chat_image_deletions (path, ministry_id)
    values (old.image_path, old.ministry_id)
    on conflict (path) do nothing;
  end if;
  return old;
end $$;

create trigger group_messages_queue_image_deletion after delete on group_messages
  for each row execute function fn_queue_chat_image_deletion();
create trigger ministry_messages_queue_image_deletion after delete on ministry_messages
  for each row execute function fn_queue_chat_image_deletion();
create trigger leader_messages_queue_image_deletion after delete on leader_messages
  for each row execute function fn_queue_chat_image_deletion();

-- For the cleanup job (service role only), one ministry at a time: its queued
-- photos, then its uploads more than a day old that no message carries (a send that
-- failed after the upload).
create or replace function chat_images_to_remove(p_ministry uuid, p_limit int default 500)
returns table (path text)
language sql stable security definer set search_path = public as $$
  (select d.path from chat_image_deletions d where d.ministry_id = p_ministry order by d.queued_at limit p_limit)
  union
  (select o.name from storage.objects o
   where o.bucket_id = 'chat-images' and o.name like p_ministry || '/%'
     and o.created_at < now() - interval '1 day'
     and not exists (select 1 from group_messages m where m.image_path = o.name)
     and not exists (select 1 from ministry_messages m where m.image_path = o.name)
     and not exists (select 1 from leader_messages m where m.image_path = o.name)
     and not exists (select 1 from chat_image_deletions d where d.path = o.name)
   order by o.created_at limit p_limit)
$$;

-- ---------- Grants ----------
revoke all on chat_image_deletions from anon;
revoke execute on function post_ministry_message(uuid, text, uuid[], text) from public, anon;
revoke execute on function fn_check_chat_image()                           from public, anon, authenticated;
revoke execute on function fn_queue_chat_image_deletion()                  from public, anon, authenticated;
revoke execute on function chat_images_to_remove(uuid, int)                from public, anon, authenticated;
grant execute on function chat_images_to_remove(uuid, int) to service_role;
revoke execute on function fn_can_upload_chat_image(text)                  from public, anon;
grant execute on function fn_can_upload_chat_image(text) to authenticated;
