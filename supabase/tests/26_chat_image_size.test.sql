-- Chat photo size (0024): a photo message may carry its width and height, both or
-- neither, only with a photo, each 1 to 4096. post_ministry_message passes them on.
begin;
select no_plan();

create function tests.img2(t text, room text, scope uuid, who text, n int) returns text language sql immutable as $$
  select tests.m(t) || '/' || room || '/' || scope || '/' || tests.u(t, who) || '/'
         || '00000000-0000-4000-8000-' || lpad(n::text, 12, '0') || '.jpg'
$$;
grant execute on function tests.img2(text, text, uuid, text, int) to authenticated;

create function tests.upload2(p_name text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('chat-images', p_name, auth.uid()::text)
$$;
grant execute on function tests.upload2(text) to authenticated;

select tests.login('a', 'member');
select tests.upload2(tests.img2('a', 'group', tests.g('a', 1), 'member', n)) from generate_series(1, 4) n;
select tests.upload2(tests.img2('a', 'ministry', tests.m('a'), 'member', 5));

select lives_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path, image_width, image_height)
                         values (%L, %L, auth.uid(), '', %L, 1200, 1600)$$,
                       tests.m('a'), tests.g('a', 1), tests.img2('a', 'group', tests.g('a', 1), 'member', 1)),
                'a photo message carries its size');
select lives_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path)
                         values (%L, %L, auth.uid(), '', %L)$$,
                       tests.m('a'), tests.g('a', 1), tests.img2('a', 'group', tests.g('a', 1), 'member', 2)),
                'or none (older apps)');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path, image_width)
                          values (%L, %L, auth.uid(), '', %L, 1200)$$,
                        tests.m('a'), tests.g('a', 1), tests.img2('a', 'group', tests.g('a', 1), 'member', 3)),
                 '23514', null, 'not a width alone');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path, image_width, image_height)
                          values (%L, %L, auth.uid(), '', %L, 0, 1600)$$,
                        tests.m('a'), tests.g('a', 1), tests.img2('a', 'group', tests.g('a', 1), 'member', 3)),
                 '23514', null, 'not a zero size');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_path, image_width, image_height)
                          values (%L, %L, auth.uid(), '', %L, 5000, 1600)$$,
                        tests.m('a'), tests.g('a', 1), tests.img2('a', 'group', tests.g('a', 1), 'member', 4)),
                 '23514', null, 'not over 4096');
select throws_ok(format($$insert into group_messages (ministry_id, group_id, profile_id, body, image_width, image_height)
                          values (%L, %L, auth.uid(), 'text', 100, 100)$$, tests.m('a'), tests.g('a', 1)),
                 '23514', null, 'not without a photo');

select lives_ok(format($$select post_ministry_message(%L, 'look', '{}', %L, 1600, 900)$$,
                       tests.m('a'), tests.img2('a', 'ministry', tests.m('a'), 'member', 5)),
                'post_ministry_message takes the size');
select lives_ok(format($$select post_ministry_message(%L, 'old call')$$, tests.m('a')),
                'and the old call still works');
reset role;
select is((select image_width || 'x' || image_height from ministry_messages
           where image_path = tests.img2('a', 'ministry', tests.m('a'), 'member', 5)), '1600x900',
          'the size is saved');

select tests.login('a', 'leader');
select tests.upload2(tests.img2('a', 'leaders', tests.m('a'), 'leader', 1));
select lives_ok(format($$insert into leader_messages (ministry_id, profile_id, body, image_path, image_width, image_height)
                         values (%L, auth.uid(), '', %L, 800, 800)$$,
                       tests.m('a'), tests.img2('a', 'leaders', tests.m('a'), 'leader', 1)),
                'the leaders chat takes it too');
select throws_ok(format($$insert into leader_messages (ministry_id, profile_id, body, image_height)
                          values (%L, auth.uid(), 'x', 800)$$, tests.m('a')),
                 '23514', null, 'with the same rules');
reset role;

select * from finish();
rollback;
