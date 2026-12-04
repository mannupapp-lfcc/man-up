-- Chat photos (0023): a man uploads only into a room he posts in, under his own id;
-- a message carries only his own upload from that exact room; a photo is readable
-- exactly when its message is (blocks, overseers, and leaving the group carry over);
-- a deleted message queues its photo for removal. Nothing here is open to clients.
begin;
select no_plan();

-- Object names used below.
create function tests.img(t text, room text, scope uuid, who text, n int) returns text language sql immutable as $$
  select tests.m(t) || '/' || room || '/' || scope || '/' || tests.u(t, who) || '/'
         || '00000000-0000-4000-8000-' || lpad(n::text, 12, '0') || '.jpg'
$$;
grant execute on function tests.img(text, text, uuid, text, int) to authenticated;

-- Upload as the current role, the way the Storage API does it (owner_id = the caller).
create function tests.upload(p_name text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('chat-images', p_name, auth.uid()::text)
$$;
grant execute on function tests.upload(text) to authenticated;

select is((select public from storage.buckets where id = 'chat-images'), false, 'the bucket is private');
select is((select allowed_mime_types from storage.buckets where id = 'chat-images'), array['image/jpeg'],
          'it takes JPEG only');

-- ---------- Uploading ----------
select tests.login('a', 'member');
select lives_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 1), 'member', 1))$$,
                'a member uploads into his own group''s folder');
select throws_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 2), 'member', 2))$$,
                 '42501', null, 'not into another group''s folder');
select throws_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 1), 'member2', 3))$$,
                 '42501', null, 'not under another man''s id');
select throws_ok($$select tests.upload(tests.img('a', 'leaders', tests.m('a'), 'member', 4))$$,
                 '42501', null, 'not into the leaders chat');
select throws_ok($$select tests.upload(tests.img('a', 'ministry', tests.g('a', 1), 'member', 5))$$,
                 '42501', null, 'the ministry room''s scope must be the ministry');
select throws_ok($$select tests.upload(replace(tests.img('a', 'group', tests.g('a', 1), 'member', 6), '.jpg', '.png'))$$,
                 '42501', null, 'only a uuid .jpg file name');
select throws_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 1), 'member', 7) || '/x.jpg')$$,
                 '42501', null, 'no extra folders');
select lives_ok($$select tests.upload(tests.img('a', 'ministry', tests.m('a'), 'member', 8))$$,
                'he uploads into the ministry chat''s folder');
select lives_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 1), 'member', 9))$$,
                'and a second group photo');
reset role;
select tests.login('b', 'member');
select throws_ok($$select tests.upload(tests.img('b', 'ministry', tests.m('a'), 'member', 1))$$,
                 '42501', null, 'a man in ministry B cannot upload into ministry A');
reset role;
select tests.login('a', 'leader');
select lives_ok($$select tests.upload(tests.img('a', 'leaders', tests.m('a'), 'leader', 1))$$,
                'a leader uploads into the leaders chat');
reset role;
update ministry_members set is_overseer = true
where ministry_id = tests.m('a') and profile_id = tests.u('a', 'admin');
select tests.login('a', 'admin');
select throws_ok($$select tests.upload(tests.img('a', 'group', tests.g('a', 1), 'admin', 1))$$,
                 '42501', null, 'an overseer cannot upload into a group he is not in');
reset role;

-- ---------- Attaching to a message ----------
select tests.login('a', 'member');
select lives_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                         values (%L, %L, auth.uid(), '', %L)$$,
                       tests.m('a'), tests.g('a', 1), tests.img('a', 'group', tests.g('a', 1), 'member', 1)),
                'a photo with no text is a message');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                          values (%L, %L, auth.uid(), 'again', %L)$$,
                        tests.m('a'), tests.g('a', 1), tests.img('a', 'group', tests.g('a', 1), 'member', 1)),
                 '23505', null, 'one photo goes on one message');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body)
                          values (%L, %L, auth.uid(), '   ')$$, tests.m('a'), tests.g('a', 1)),
                 '23514', null, 'no text and no photo is refused');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body)
                          values (%L, %L, auth.uid(), repeat('x', 2001))$$, tests.m('a'), tests.g('a', 1)),
                 '23514', null, 'more than 2000 characters is refused');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                          values (%L, %L, auth.uid(), 'x', %L)$$,
                        tests.m('a'), tests.g('a', 1), tests.img('a', 'group', tests.g('a', 1), 'member', 99)),
                 '23503', null, 'a photo that was never uploaded is refused');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                          values (%L, %L, auth.uid(), 'x', %L)$$,
                        tests.m('a'), tests.g('a', 1), tests.img('a', 'ministry', tests.m('a'), 'member', 8)),
                 '42501', null, 'a photo from another room is refused');
reset role;
select tests.login('a', 'member2');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                          values (%L, %L, auth.uid(), 'x', %L)$$,
                        tests.m('a'), tests.g('a', 1), tests.img('a', 'group', tests.g('a', 1), 'member', 9)),
                 '42501', null, 'another man''s upload is refused');
reset role;
select tests.login('a', 'member');
select lives_ok(format($$select post_ministry_message(%L, '', '{}', %L)$$,
                       tests.m('a'), tests.img('a', 'ministry', tests.m('a'), 'member', 8)),
                'post_ministry_message takes a photo alone');
select throws_ok(format($$select post_ministry_message(%L, '  ')$$, tests.m('a')),
                 '22023', null, 'but not nothing at all');
reset role;
select tests.login('a', 'leader');
select lives_ok(format($$insert into leader_messages (ministry_id, profile_id, body, image_path)
                         values (%L, auth.uid(), 'from the retreat', %L)$$,
                       tests.m('a'), tests.img('a', 'leaders', tests.m('a'), 'leader', 1)),
                'a leader posts a photo in the leaders chat');
reset role;

-- ---------- Reading ----------
create function tests.sees(p_name text) returns int language sql as $$
  select count(*)::int from storage.objects where bucket_id = 'chat-images' and name = p_name
$$;
grant execute on function tests.sees(text) to authenticated;

select tests.login('a', 'member2');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 1, 'his group sees the photo');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 9)), 0, 'but not an upload never posted');
select is(tests.sees(tests.img('a', 'ministry', tests.m('a'), 'member', 8)), 1, 'the ministry sees a ministry chat photo');
select is(tests.sees(tests.img('a', 'leaders', tests.m('a'), 'leader', 1)), 0, 'a member never sees a leaders chat photo');
reset role;
select tests.login('a', 'member');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 9)), 1, 'he sees his own upload');
reset role;
select tests.login('a', 'other');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 0, 'another group does not');
reset role;
select tests.login('a', 'former');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 0, 'a man who left the group does not');
reset role;
select tests.login('a', 'admin');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 1, 'an overseer does (signed off 2026-12-04)');
select is(tests.sees(tests.img('a', 'leaders', tests.m('a'), 'leader', 1)), 1, 'an admin sees a leaders chat photo');
reset role;
update ministry_members set is_overseer = false
where ministry_id = tests.m('a') and profile_id = tests.u('a', 'admin');
select tests.login('a', 'admin');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 0, 'a plain admin does not');
reset role;
select tests.login('b', 'admin');
select is(tests.n(format($$select 1 from storage.objects where name like %L$$, tests.m('a') || '/%')), 0,
          'ministry B sees no ministry A photo');
reset role;
insert into user_blocks (ministry_id, blocker_id, blocked_id)
values (tests.m('a'), tests.u('a', 'member2'), tests.u('a', 'member'));
select tests.login('a', 'member2');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 0, 'a man he blocked: his photos disappear too');
reset role;

-- ---------- Removal ----------
select tests.login('a', 'member');
update storage.objects set name = 'renamed.jpg' where name = tests.img('a', 'group', tests.g('a', 1), 'member', 9);
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 9)), 1, 'he cannot rename an upload (no update policy)');
select lives_ok($$delete from group_messages where image_path is not null and profile_id = auth.uid()$$,
                'he deletes his photo message');
reset role;
select tests.login('a', 'other_leader');
select is(tests.sees(tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 0, 'the photo is gone with it');
reset role;
select is((select count(*)::int from chat_image_deletions where path = tests.img('a', 'group', tests.g('a', 1), 'member', 1)), 1,
          'and queued for removal');
select ok(tests.img('a', 'group', tests.g('a', 1), 'member', 1) in (select path from chat_images_to_remove(tests.m('a'))),
          'the cleanup job is handed it');
update storage.objects set created_at = now() - interval '2 days'
where name = tests.img('a', 'group', tests.g('a', 1), 'member', 9);
select ok(tests.img('a', 'group', tests.g('a', 1), 'member', 9) in (select path from chat_images_to_remove(tests.m('a'))),
          'and an upload never posted, once a day old');
select ok(tests.img('a', 'group', tests.g('a', 1), 'member', 9) not in (select path from chat_images_to_remove(tests.m('b'))),
          'never as part of another ministry''s cleanup');
select ok(tests.img('a', 'ministry', tests.m('a'), 'member', 8) not in (select path from chat_images_to_remove(tests.m('a'))),
          'but never a photo still in a message');

delete from auth.users where id = tests.u('a', 'leader');
select is((select count(*)::int from chat_image_deletions where path = tests.img('a', 'leaders', tests.m('a'), 'leader', 1)), 1,
          'a deleted account queues his photos');

select tests.login('a', 'member');
select is(tests.n('select 1 from chat_image_deletions'), 0, 'the queue is closed to clients (RLS, no policies)');
select throws_ok(format($$insert into chat_image_deletions (path, ministry_id) values ('x', %L)$$, tests.m('a')),
                 '42501', null, 'and cannot be written');
select throws_ok(format($$select chat_images_to_remove(%L)$$, tests.m('a')), '42501', null, 'and so is the cleanup list');
reset role;

select * from finish();
rollback;
