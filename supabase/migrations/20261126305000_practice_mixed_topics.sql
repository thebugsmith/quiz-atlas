-- Practice with no topic ticked is a mixed round, not an empty one.
--
-- The practice pool required `t.slug = any (p_topics)` while the setup screen sends an empty
-- array for "All topics" (and for a cleared pick), so the ordinary Practice start matched no
-- questions and failed with `insufficient_inventory:0`. Classic and Survival already read an
-- empty array as every topic; practice now does the same, in both the count and the insert.

create or replace function public.game_create_practice_attempt(
  p_attempt_id uuid,
  p_owner uuid,
  p_seed text,
  p_source text,
  p_topics text[],
  p_difficulty text,
  p_count integer,
  p_create_key text
)
returns jsonb
language plpgsql
as $$
declare
  v_available integer;
  v_created integer;
  v_existing public.attempts%rowtype;
  v_attempt public.attempts%rowtype;
begin
  if p_source not in ('topics', 'bookmarks', 'missed') then
    raise exception 'invalid_source' using errcode = '22023';
  end if;
  if p_count < 1 or p_count > 50 then
    raise exception 'invalid_count' using errcode = '22023';
  end if;

  select * into v_existing
    from public.attempts
   where owner_id = p_owner and create_key = p_create_key;

  if found then
    return jsonb_build_object(
      'attempt_id', v_existing.id, 'status', v_existing.status, 'mode', v_existing.mode,
      'question_count', v_existing.question_count, 'reused', true
    );
  end if;

  select count(*) into v_available
    from (
      select q.id
        from content.questions q
        join content.question_versions v on v.id = q.current_version_id
        join content.topics t on t.id = v.topic_id
       where q.archived_at is null
         and t.is_active
         and (
           (p_source = 'topics'
             and (cardinality(coalesce(p_topics, '{}')) = 0 or t.slug = any (p_topics))
             and (p_difficulty = 'mixed' or v.difficulty::text = p_difficulty))
           or (p_source = 'bookmarks'
             and exists (select 1 from public.bookmarks b
                          where b.question_id = q.id and b.owner_id = p_owner))
           or (p_source = 'missed'
             and exists (select 1
                           from public.attempt_answers aa
                           join public.attempt_questions aq on aq.id = aa.attempt_question_id
                           join public.attempts a on a.id = aq.attempt_id
                          where a.owner_id = p_owner
                            and aq.question_id = q.id
                            and aa.action = 'answer'
                            and not aa.is_correct))
         )
    ) as pool;

  if v_available = 0 then
    raise exception 'insufficient_inventory:%', v_available using errcode = 'P0002';
  end if;

  insert into public.attempts (id, owner_id, mode, status, config, rules_version,
                               selection_seed, question_count, create_key)
  values (
    p_attempt_id, p_owner, 'practice', 'ready',
    jsonb_build_object(
      'topics', p_topics, 'difficulty', p_difficulty, 'count', least(p_count, v_available),
      'source', p_source, 'ranked', false
    ),
    1, p_seed, least(p_count, v_available), p_create_key
  )
  returning * into v_attempt;

  insert into public.attempt_questions (attempt_id, position, question_id, question_version_id, option_order)
  select v_attempt.id,
         row_number() over (order by md5(v_attempt.selection_seed || q.id::text)),
         q.id, v.id,
         (select jsonb_agg((option ->> 'id')::integer order by (option ->> 'id')::integer)
            from jsonb_array_elements(v.options) as option)
    from content.questions q
    join content.question_versions v on v.id = q.current_version_id
    join content.topics t on t.id = v.topic_id
   where q.archived_at is null
     and t.is_active
     and (
       (p_source = 'topics'
         and (cardinality(coalesce(p_topics, '{}')) = 0 or t.slug = any (p_topics))
         and (p_difficulty = 'mixed' or v.difficulty::text = p_difficulty))
       or (p_source = 'bookmarks'
         and exists (select 1 from public.bookmarks b
                      where b.question_id = q.id and b.owner_id = p_owner))
       or (p_source = 'missed'
         and exists (select 1
                       from public.attempt_answers aa
                       join public.attempt_questions aq on aq.id = aa.attempt_question_id
                       join public.attempts a on a.id = aq.attempt_id
                      where a.owner_id = p_owner
                        and aq.question_id = q.id
                        and aa.action = 'answer'
                        and not aa.is_correct))
     )
   order by md5(v_attempt.selection_seed || q.id::text)
   limit least(p_count, v_available);

  get diagnostics v_created = row_count;

  return jsonb_build_object(
    'attempt_id', v_attempt.id, 'status', v_attempt.status, 'mode', v_attempt.mode,
    'question_count', v_created, 'reused', false
  );
end;
$$;;

revoke all on function public.game_create_practice_attempt(uuid, uuid, text, text, text[], text, integer, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.game_create_practice_attempt(uuid, uuid, text, text, text[], text, integer, text) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.game_create_practice_attempt(uuid, uuid, text, text, text[], text, integer, text) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on function public.game_create_practice_attempt(uuid, uuid, text, text, text[], text, integer, text) from authenticated;
  end if;
end $$;
