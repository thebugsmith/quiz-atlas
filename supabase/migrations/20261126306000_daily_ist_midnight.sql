-- The daily challenge runs on Indian time and shows today's standings while it is open.
--
-- Three rules changed together:
--   * the challenge date is the IST (Asia/Kolkata) date, so a new set opens at 00:00 IST
--     instead of 05:30 IST, and `closes_at` is the next IST midnight;
--   * a set holds 25 questions, not 10;
--   * the leaderboard is public from the first result rather than only after closure. The
--     embargo on answers, keys and explanations is untouched — this exposes standings, not
--     solutions.
--
-- The last block resets today's set once: it was built under the ten-question rule and has a
-- single test attempt, so both the challenge and that attempt are replaced by a 25-question set.

create or replace function public.game_ist_today()
returns date
language sql
stable
as $$
  -- One definition of "today" for the whole daily feature.
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

revoke all on function public.game_ist_today() from public;

CREATE OR REPLACE FUNCTION public.game_ensure_daily_challenge(p_date date DEFAULT NULL::date)
 RETURNS daily_challenges
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_date date := coalesce(p_date, public.game_ist_today());
  v_challenge public.daily_challenges%rowtype;
  v_count integer;
  v_pool integer;
begin
  perform pg_advisory_xact_lock(hashtext('daily_challenge:' || v_date::text));

  select * into v_challenge from public.daily_challenges where challenge_date = v_date;
  if found then
    return v_challenge;
  end if;

  select count(*) into v_pool
    from content.questions q
    join content.question_versions v on v.id = q.current_version_id
    join content.topics t on t.id = v.topic_id
   where q.archived_at is null
     and q.quarantined_at is null
     and t.is_active;

  if v_pool < 25 then
    raise exception 'insufficient_inventory:%', v_pool using errcode = 'P0002';
  end if;

  insert into public.daily_challenges (challenge_date, locale, question_count)
  values (v_date, 'en', 25)
  returning * into v_challenge;

  -- Same order for everyone: a stable hash of the date and the question id.
  insert into public.daily_challenge_questions
    (challenge_id, position, question_id, question_version_id, option_order)
  select v_challenge.id,
         row_number() over (order by md5(v_date::text || q.id::text)),
         q.id,
         v.id,
         (select jsonb_agg((option ->> 'id')::integer order by (option ->> 'id')::integer)
            from jsonb_array_elements(v.options) as option)
    from content.questions q
    join content.question_versions v on v.id = q.current_version_id
    join content.topics t on t.id = v.topic_id
   where q.archived_at is null
     and q.quarantined_at is null
     and t.is_active
   order by md5(v_date::text || q.id::text)
   limit 25;

  get diagnostics v_count = row_count;

  update public.daily_challenges set question_count = v_count where id = v_challenge.id
  returning * into v_challenge;

  return v_challenge;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.game_daily_status(p_owner uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_date date := public.game_ist_today();
  v_challenge public.daily_challenges%rowtype;
  v_attempt public.attempts%rowtype;
  v_closes timestamptz := (public.game_ist_today() + 1)::timestamp at time zone 'Asia/Kolkata';
  v_previous jsonb;
  v_can_start boolean := true;
begin
  v_challenge := public.game_ensure_daily_challenge(v_date);

  select * into v_attempt
    from public.attempts
   where owner_id = p_owner
     and mode = 'daily'
     and (config ->> 'challengeId') = v_challenge.id::text
     and (config ->> 'ranked') = 'true'
   order by created_at
   limit 1;

  if found then
    v_can_start := false;
  end if;

  select jsonb_build_object(
           'attempt_id', a.id, 'status', a.status, 'score', a.score,
           'correct_count', a.correct_count, 'wrong_count', a.wrong_count,
           'question_count', a.question_count, 'finished_at', a.finished_at
         )
    into v_previous
    from public.attempts a
   where a.owner_id = p_owner
     and a.mode = 'daily'
     and (a.config ->> 'challengeId') = v_challenge.id::text
   order by a.created_at desc
   limit 1;

  return jsonb_build_object(
    'challenge_id', v_challenge.id,
    'date', v_challenge.challenge_date,
    'question_count', v_challenge.question_count,
    'closes_at', v_closes,
    'closed', v_challenge.closed_at is not null or v_challenge.challenge_date < v_date,
    'attempt', v_previous,
    'can_start_ranked', v_can_start,
    'ranked', v_attempt.id is not null
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.game_create_daily_attempt(p_owner uuid, p_create_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_challenge public.daily_challenges%rowtype;
  v_existing public.attempts%rowtype;
  v_attempt public.attempts%rowtype;
  v_ranked boolean;
  v_guest boolean;
begin
  v_challenge := public.game_ensure_daily_challenge();

  select is_anonymous into v_guest from auth.users where id = p_owner;
  v_ranked := not coalesce(v_guest, true);

  select * into v_existing
    from public.attempts
   where owner_id = p_owner and create_key = p_create_key;
  if found then
    return jsonb_build_object(
      'attempt_id', v_existing.id, 'status', v_existing.status, 'mode', 'daily',
      'question_count', v_existing.question_count, 'reused', true
    );
  end if;

  if v_ranked then
    select * into v_existing
      from public.attempts
     where owner_id = p_owner
       and mode = 'daily'
       and (config ->> 'challengeId') = v_challenge.id::text
       and (config ->> 'ranked') = 'true';
    if found then
      -- Replay is allowed only once the window has closed, and it is unranked.
      if v_challenge.closed_at is not null
         or v_challenge.challenge_date < public.game_ist_today() then
        v_ranked := false;
      else
        raise exception 'already_played' using errcode = 'P0001';
      end if;
    end if;
  end if;

  insert into public.attempts (owner_id, mode, status, config, rules_version,
                               selection_seed, question_count, create_key)
  values (
    p_owner, 'daily', 'ready',
    jsonb_build_object(
      'challengeId', v_challenge.id,
      'challengeDate', v_challenge.challenge_date,
      'ranked', v_ranked
    ),
    v_challenge.rules_version,
    v_challenge.id::text,
    v_challenge.question_count,
    p_create_key
  )
  returning * into v_attempt;

  insert into public.attempt_questions (attempt_id, position, question_id, question_version_id, option_order)
  select v_attempt.id, dcq.position, dcq.question_id, dcq.question_version_id, dcq.option_order
    from public.daily_challenge_questions dcq
   where dcq.challenge_id = v_challenge.id
   order by dcq.position;

  return jsonb_build_object(
    'attempt_id', v_attempt.id, 'status', v_attempt.status, 'mode', 'daily',
    'question_count', v_attempt.question_count, 'reused', false
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.game_daily_leaderboard(p_viewer uuid, p_date date, p_limit integer DEFAULT 25, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_challenge public.daily_challenges%rowtype;
  v_closed boolean;
  v_rows jsonb;
  v_total integer;
  v_me jsonb;
  v_limit integer := greatest(1, least(coalesce(p_limit, 25), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
begin
  select * into v_challenge from public.daily_challenges where challenge_date = p_date;
  if not found then
    return jsonb_build_object(
      'date', p_date, 'closed', true, 'exists', false,
      'rows', '[]'::jsonb, 'total', 0, 'me', null, 'voided', false
    );
  end if;

  v_closed := v_challenge.closed_at is not null
              or v_challenge.challenge_date < public.game_ist_today();

  -- The board is live: today's standings are public while the challenge runs, so players can
  -- see where they stand. Answers and explanations stay embargoed until it closes.
  select count(*) into v_total
    from public.attempts a
   where a.mode = 'daily'
     and (a.config ->> 'challengeId') = v_challenge.id::text
     and (a.config ->> 'ranked') = 'true'
     and a.status = 'completed'
     and a.voided_at is null;

  select jsonb_build_object(
           'rank', 1 + (
             select count(*) from public.attempts rival
              where rival.mode = 'daily'
                and (rival.config ->> 'challengeId') = v_challenge.id::text
                and (rival.config ->> 'ranked') = 'true'
                and rival.status = 'completed'
                and rival.voided_at is null
                and rival.score > mine.score
           ),
           'score', mine.score,
           'correct_count', mine.correct_count,
           'question_count', mine.question_count
         )
    into v_me
    from public.attempts mine
   where mine.owner_id = p_viewer
     and mine.mode = 'daily'
     and (mine.config ->> 'challengeId') = v_challenge.id::text
     and (mine.config ->> 'ranked') = 'true'
     and mine.status = 'completed'
     and mine.voided_at is null
   limit 1;

  if v_challenge.voided_at is null then
    select coalesce(jsonb_agg(row order by position), '[]'::jsonb) into v_rows
      from (
        select jsonb_build_object(
                 'rank', rank() over (order by a.score desc),
                 'display_name', case when a.owner_id = p_viewer or coalesce(p.leaderboard_public, true)
                                      then coalesce(p.display_name, 'Player ' || upper(left(replace(a.owner_id::text, '-', ''), 6)))
                                      else null end,
                 'score', a.score,
                 'correct_count', a.correct_count,
                 'question_count', a.question_count,
                 'is_self', a.owner_id = p_viewer
               ) as row,
               rank() over (order by a.score desc) as position
          from public.attempts a
          left join public.profiles p on p.id = a.owner_id
         where a.mode = 'daily'
           and (a.config ->> 'challengeId') = v_challenge.id::text
           and (a.config ->> 'ranked') = 'true'
           and a.status = 'completed'
           and a.voided_at is null
         order by a.score desc
         limit v_limit offset v_offset
      ) rows;
  else
    v_rows := '[]'::jsonb;
  end if;

  return jsonb_build_object(
    'date', v_challenge.challenge_date,
    'closed', v_closed,
    'live', not v_closed,
    'exists', true,
    'voided', v_challenge.voided_at is not null,
    'void_reason', v_challenge.void_reason,
    'rows', v_rows,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset,
    'me', v_me
  );
end;
$function$
;

revoke all on function public.game_ensure_daily_challenge(date) from public;
revoke all on function public.game_daily_status(uuid) from public;
revoke all on function public.game_create_daily_attempt(uuid, text) from public;
revoke all on function public.game_daily_leaderboard(uuid, date, integer, integer) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.game_ist_today() to service_role;
    grant execute on function public.game_ensure_daily_challenge(date) to service_role;
    grant execute on function public.game_daily_status(uuid) to service_role;
    grant execute on function public.game_create_daily_attempt(uuid, text) to service_role;
    grant execute on function public.game_daily_leaderboard(uuid, date, integer, integer) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.game_ist_today() from anon;
    revoke all on function public.game_ensure_daily_challenge(date) from anon;
    revoke all on function public.game_daily_status(uuid) from anon;
    revoke all on function public.game_create_daily_attempt(uuid, text) from anon;
    revoke all on function public.game_daily_leaderboard(uuid, date, integer, integer) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on function public.game_ist_today() from authenticated;
    revoke all on function public.game_ensure_daily_challenge(date) from authenticated;
    revoke all on function public.game_daily_status(uuid) from authenticated;
    revoke all on function public.game_create_daily_attempt(uuid, text) from authenticated;
    revoke all on function public.game_daily_leaderboard(uuid, date, integer, integer) from authenticated;
  end if;
end $$;

-- One-off reset of today's set (see the header).
do $$
declare
  v_today date := public.game_ist_today();
  v_id uuid;
begin
  select id into v_id from public.daily_challenges where challenge_date = v_today;
  if v_id is not null then
    delete from public.attempts
     where mode = 'daily' and (config ->> 'challengeId') = v_id::text;
    delete from public.daily_challenges where id = v_id;
  end if;
end $$;

select public.game_ensure_daily_challenge();
