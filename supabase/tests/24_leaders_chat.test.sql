-- Leaders chat (0022): only current co-leaders, leaders, and admins of the ministry
-- read, post, or react. A man moved back to member loses it at once. Blocks hide a
-- man's posts; reports and resolve_report cover it; a post pushes the other leaders.
begin;
select no_plan();

-- Fixture: 'colead' posted 'leader message a'; 'admin' reacted 'pray'.
-- Its id, captured as postgres, so a test can aim at it even where RLS hides it.
create table tests.ids as select (select id from leader_messages where body = 'leader message a') as lmsg;
grant select on tests.ids to authenticated;

-- ---------- Reading ----------
select tests.login('a', 'leader');
select is(tests.n('select 1 from leader_messages'), 1, 'a leader reads the leaders chat');
select is(tests.n('select 1 from leader_message_reactions'), 1, 'and its reactions');
reset role;
select tests.login('a', 'colead');
select is(tests.n('select 1 from leader_messages'), 1, 'a co-leader reads it');
reset role;
select tests.login('a', 'admin');
select is(tests.n('select 1 from leader_messages'), 1, 'an admin reads it');
reset role;
select tests.login('a', 'other_leader');
select is(tests.n('select 1 from leader_messages'), 1, 'the leader of another group reads it (ministry wide)');
reset role;
select tests.login('a', 'member');
select is(tests.n('select 1 from leader_messages'), 0, 'a member reads nothing');
select is(tests.n('select 1 from leader_message_reactions'), 0, 'and no reactions');
reset role;
select tests.login('a', 'unplaced');
select is(tests.n('select 1 from leader_messages'), 0, 'an unplaced member reads nothing');
reset role;
select tests.login('b', 'leader');
select is(tests.n('select 1 from leader_messages'), 1, 'ministry B leaders see only their own');
select is(tests.n(format('select 1 from leader_messages where ministry_id = %L', tests.m('a'))), 0,
          'nothing from ministry A');
select is(tests.n(format('select 1 from leader_message_reactions where ministry_id = %L', tests.m('a'))), 0,
          'and no ministry A reactions');
reset role;

-- ---------- Posting ----------
select tests.login('a', 'member');
select throws_ok(format($$insert into leader_messages (ministry_id, profile_id, body) values (%L, %L, 'hi')$$,
                        tests.m('a'), tests.u('a', 'member')),
                 '42501', null, 'a member cannot post');
reset role;
select tests.login('b', 'leader');
select throws_ok(format($$insert into leader_messages (ministry_id, profile_id, body) values (%L, %L, 'hi')$$,
                        tests.m('a'), tests.u('b', 'leader')),
                 '42501', null, 'a leader in ministry B cannot post in ministry A');
reset role;
select tests.login('a', 'leader');
select throws_ok(format($$insert into leader_messages (ministry_id, profile_id, body) values (%L, %L, 'hi')$$,
                        tests.m('a'), tests.u('a', 'colead')),
                 '42501', null, 'a leader cannot post as another man');
select throws_ok(format($$insert into leader_messages (ministry_id, profile_id, body) values (%L, %L, '   ')$$,
                        tests.m('a'), tests.u('a', 'leader')),
                 '23514', null, 'an empty message is refused');
select lives_ok(format($$insert into leader_messages (ministry_id, profile_id, body) values (%L, %L, 'leader message from leader')$$,
                       tests.m('a'), tests.u('a', 'leader')),
                'a leader posts as himself');
select throws_ok($$update leader_messages set body = 'edited' where body = 'leader message from leader'$$,
                 '42501', null, 'messages cannot be edited');
reset role;

-- ---------- Push ----------
select is(
  array(select o.profile_id from push_outbox o join leader_messages lm on lm.id = o.ref_id
        where o.kind = 'leader_message' and lm.body = 'leader message from leader' order by 1),
  array[tests.u('a', 'admin'), tests.u('a', 'colead'), tests.u('a', 'other_leader')]::uuid[],
  'a post queues a push for every other leader, co-leader, and admin, and no member');

-- ---------- Reactions ----------
select tests.login('a', 'leader');
select lives_ok($$insert into leader_message_reactions (message_id, profile_id, reaction)
                  select id, auth.uid(), 'amen' from leader_messages where body = 'leader message a'$$,
                'a leader reacts');
select is((select ministry_id from leader_message_reactions where reaction = 'amen'), tests.m('a'),
          'the ministry comes from the message');
reset role;
select tests.login('a', 'member');
select throws_ok(format($$insert into leader_message_reactions (message_id, profile_id, reaction)
                          select lmsg, %L, 'heart' from tests.ids$$,
                        tests.u('a', 'member')),
                 '42501', null, 'a member cannot react');
reset role;

-- ---------- Reports ----------
select tests.login('a', 'member');
select throws_ok(format($$insert into content_reports (ministry_id, reporter_id, target_type, target_id)
                          select %L, %L, 'leader_message', lmsg from tests.ids$$,
                        tests.m('a'), tests.u('a', 'member')),
                 '42501', null, 'a member cannot report what he cannot see');
reset role;
select tests.login('a', 'leader');
select lives_ok(format($$insert into content_reports (ministry_id, reporter_id, target_type, target_id)
                         select %L, %L, 'leader_message', id from leader_messages where body = 'leader message a'$$,
                       tests.m('a'), tests.u('a', 'leader')),
                'a leader reports a message in the leaders chat');
reset role;
select tests.login('a', 'admin');
select lives_ok($$select resolve_report(id, true) from content_reports where target_type = 'leader_message'$$,
                'an admin removes it');
select is(tests.n($$select 1 from leader_messages where body = 'leader message a'$$), 0, 'the message is gone');
select is(tests.n($$select 1 from leader_message_reactions where reaction = 'pray'$$), 0, 'with its reactions');
reset role;

-- ---------- Blocks ----------
insert into user_blocks (ministry_id, blocker_id, blocked_id)
values (tests.m('a'), tests.u('a', 'colead'), tests.u('a', 'leader'));
select tests.login('a', 'colead');
select is(tests.n('select 1 from leader_messages'), 0, 'a man he blocked disappears for him');
reset role;

-- ---------- Deleting ----------
select tests.login('a', 'other_leader');
select lives_ok($$delete from leader_messages$$, 'deleting another man''s message is a no-op');
reset role;
select is((select count(*)::int from leader_messages where ministry_id = tests.m('a')), 1, 'it is still there');
select tests.login('a', 'leader');
select lives_ok($$delete from leader_messages where profile_id = auth.uid()$$, 'he deletes his own');
reset role;
select is((select count(*)::int from leader_messages where ministry_id = tests.m('a')), 0, 'and it is gone');

-- ---------- Moved back to member ----------
update ministry_members set role = 'member'
where ministry_id = tests.m('b') and profile_id = tests.u('b', 'colead');
select tests.login('b', 'colead');
select is(tests.n('select 1 from leader_messages'), 0, 'a co-leader moved back to member loses the room, history included');
reset role;

-- ---------- Account deletion ----------
delete from auth.users where id = tests.u('b', 'colead');
select is((select count(*)::int from leader_messages where ministry_id = tests.m('b')), 0,
          'his messages go with his account');

select * from finish();
rollback;
