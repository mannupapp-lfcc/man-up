-- ============================================================
-- Man Up - Chat photo size (0024_chat_image_size.sql).
-- Kevin reviews every policy and function here before push.
--
-- A message with a photo also stores the photo's width and height in pixels, so the
-- app can draw the bubble in the photo's own shape before the photo loads (no
-- cropping into a square, no list jumping while photos arrive). Approved by Kevin
-- 2026-12-05 (option 1).
--
--   image_width, image_height    on group_messages, ministry_messages,
--                                leader_messages. Both set or both empty; only with
--                                a photo; 1 to 4096 each. Photos sent before this
--                                (and by app 1.1.0 preview builds) have none and
--                                show as a square.
--   post_ministry_message        gains p_image_width and p_image_height (default
--                                null, so every older call still works).
--
-- No policy changes. The size is not content and reaches no score or dashboard.
-- ============================================================

alter table group_messages    add column image_width int, add column image_height int;
alter table ministry_messages add column image_width int, add column image_height int;
alter table leader_messages   add column image_width int, add column image_height int;

alter table group_messages add constraint group_messages_image_size_check
  check (coalesce(image_width is null and image_height is null, false)
         or coalesce(image_path is not null and image_width between 1 and 4096 and image_height between 1 and 4096, false));
alter table ministry_messages add constraint ministry_messages_image_size_check
  check (coalesce(image_width is null and image_height is null, false)
         or coalesce(image_path is not null and image_width between 1 and 4096 and image_height between 1 and 4096, false));
alter table leader_messages add constraint leader_messages_image_size_check
  check (coalesce(image_width is null and image_height is null, false)
         or coalesce(image_path is not null and image_width between 1 and 4096 and image_height between 1 and 4096, false));

-- ---------- Ministry chat posting takes the size ----------
-- Same as 0023, plus p_image_width and p_image_height.
drop function post_ministry_message(uuid, text, uuid[], text);
create or replace function post_ministry_message(p_ministry uuid, p_body text, p_mentions uuid[] default '{}', p_image_path text default null,
                                                 p_image_width int default null, p_image_height int default null)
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
  insert into ministry_messages (ministry_id, profile_id, body, mentions, image_path, image_width, image_height)
  values (p_ministry, auth.uid(), btrim(coalesce(p_body, '')), v_mentions, p_image_path, p_image_width, p_image_height)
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

-- ---------- Grants ----------
revoke execute on function post_ministry_message(uuid, text, uuid[], text, int, int) from public, anon;
