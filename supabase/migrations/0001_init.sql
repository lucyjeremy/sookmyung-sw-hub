-- 0001_init.sql: 회원별 데이터를 서버에 저장하기 위한 표와 규칙
--
-- 이메일과 비밀번호는 Supabase Auth가 auth.users에 따로 보관한다. (비밀번호는 원래 값을 알 수 없는 형태로만 저장)
-- 아래 표는 모두 RLS를 켜서, 로그인한 본인의 줄만 읽고 쓸 수 있다.

-- 새로 만드는 표와 함수는 기본으로 막고, 필요한 권한만 맨 아래에서 하나씩 연다
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;


-- ───────────── 표 ─────────────

-- 회원 이름. 이메일은 여기에 복사하지 않는다
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 20),
  created_at timestamptz not null default now()
);

-- 관리자 목록. 화면에서는 추가할 수 없고 SQL로만 넣는다
create table public.admins (
  user_id uuid primary key references public.profiles(id) on delete cascade
);

-- 북마크. activity_id는 구글 시트의 id
create table public.bookmarks (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  activity_id text not null check (char_length(activity_id) between 1 and 50),
  created_at timestamptz not null default now(),
  primary key (user_id, activity_id)
);

-- 신청 상태. 활동 하나에 상태 하나
create table public.application_statuses (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  activity_id text not null check (char_length(activity_id) between 1 and 50),
  status text not null check (status in ('신청완료', '활동중', '활동완료')),
  primary key (user_id, activity_id)
);

-- 후기. 활동 하나에 한 번만 쓸 수 있다
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  activity_id text not null check (char_length(activity_id) between 1 and 50),
  activity_title text not null check (char_length(activity_title) between 1 and 300),
  content text not null check (char_length(content) between 1 and 2000),
  rating int not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (user_id, activity_id)
);

-- 활동 제보
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  organization text not null default '' check (char_length(organization) <= 100),
  apply_link text not null check (apply_link ~* '^https?://' and char_length(apply_link) <= 1000),
  description text not null default '' check (char_length(description) <= 2000),
  status text not null default '대기' check (status in ('대기', '승인', '반려')),
  admin_comment text not null default '' check (char_length(admin_comment) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_user_id on public.reports (user_id);

-- 1:1 채팅방. 두 사람의 순서를 고정해서 같은 방이 두 번 생기지 않게 한다
create table public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index chat_rooms_user_b on public.chat_rooms (user_b);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index chat_messages_room_id on public.chat_messages (room_id, id);
create index chat_messages_sender_id on public.chat_messages (sender_id);


-- ───────────── 규칙(RLS): 누가 어떤 줄을 읽고 쓸 수 있는지 ─────────────

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.bookmarks enable row level security;
alter table public.application_statuses enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;

create policy "본인이 관리자인지만 확인" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "이름은 본인, 관리자, 채팅 상대만 조회" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
    or exists (
      select 1 from public.chat_rooms r
      where (r.user_a = (select auth.uid()) and r.user_b = profiles.id)
         or (r.user_b = (select auth.uid()) and r.user_a = profiles.id)
    )
  );

create policy "본인 이름만 수정" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "본인 북마크만 조회" on public.bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "본인 북마크만 추가" on public.bookmarks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "본인 북마크만 삭제" on public.bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "본인 신청 상태만 조회" on public.application_statuses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "본인 신청 상태만 추가" on public.application_statuses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "본인 신청 상태만 수정" on public.application_statuses
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "본인 신청 상태만 삭제" on public.application_statuses
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "본인 후기만 조회" on public.reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy "활동완료한 활동에만 본인 후기 작성" on public.reviews
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.application_statuses s
      where s.user_id = (select auth.uid())
        and s.activity_id = reviews.activity_id
        and s.status = '활동완료'
    )
  );
create policy "본인 후기만 수정" on public.reviews
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "본인 후기만 삭제" on public.reviews
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "제보는 본인과 관리자만 조회" on public.reports
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
  );
create policy "본인 이름으로만 제보" on public.reports
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "제보 검토는 관리자만" on public.reports
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "제보는 본인과 관리자만 삭제" on public.reports
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
  );

create policy "참여한 채팅방만 조회" on public.chat_rooms
  for select to authenticated using ((select auth.uid()) in (user_a, user_b));
create policy "참여한 채팅방만 삭제" on public.chat_rooms
  for delete to authenticated using ((select auth.uid()) in (user_a, user_b));

-- chat_rooms도 위 규칙이 걸려 있어서, 내가 참여한 방일 때만 exists가 참이 된다
create policy "참여한 방의 메시지만 조회" on public.chat_messages
  for select to authenticated
  using (exists (select 1 from public.chat_rooms r where r.id = room_id));
create policy "참여한 방에 본인 이름으로만 전송" on public.chat_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (select 1 from public.chat_rooms r where r.id = room_id)
  );


-- ───────────── 함수 ─────────────

-- 회원 목록(auth.users)은 브라우저에서 읽을 수 없다. 꼭 필요한 두 가지만 서버 안의 함수가 대신 처리한다
create schema private;
grant usage on schema private to authenticated;

-- 상대 이메일로 채팅방 열기 (이미 있으면 그 방을 돌려준다)
create function private.start_chat(other_email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  other uuid;
  room uuid;
begin
  if me is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select p.id into other
  from auth.users u join public.profiles p on p.id = u.id
  where u.email = lower(btrim(other_email));

  if other is null then
    raise exception '존재하지 않는 회원입니다.';
  end if;
  if other = me then
    raise exception '자기 자신과는 채팅할 수 없어요.';
  end if;

  insert into public.chat_rooms (user_a, user_b)
  values (least(me, other), greatest(me, other))
  on conflict (user_a, user_b) do nothing;

  select r.id into room
  from public.chat_rooms r
  where r.user_a = least(me, other) and r.user_b = greatest(me, other);
  return room;
end;
$$;

create function public.start_chat(other_email text) returns uuid
language sql security invoker set search_path = ''
as $$ select private.start_chat(other_email) $$;

-- 회원 탈퇴. 계정을 지우면 위의 표에서도 본인 데이터가 함께 지워진다 (on delete cascade)
create function private.delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다.';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

create function public.delete_my_account() returns void
language sql security invoker set search_path = ''
as $$ select private.delete_my_account() $$;

-- 서버가 살아 있는지 확인 (무료 프로젝트가 잠들지 않게 매일 한 번 부른다)
create function public.ping() returns timestamptz
language sql stable security invoker set search_path = ''
as $$ select now() $$;


-- ───────────── 권한: 위 규칙 안에서 쓸 수 있는 동작과 칸 ─────────────

grant select, update (name) on public.profiles to authenticated;
grant select on public.admins to authenticated;
grant select, insert (activity_id), delete on public.bookmarks to authenticated;
grant select, insert (activity_id, status), update (activity_id, status), delete on public.application_statuses to authenticated;
grant select, insert (activity_id, activity_title, content, rating), update (content, rating, updated_at), delete on public.reviews to authenticated;
-- 제보자는 status(승인 여부)를 넣을 수 없다. 수정은 관리자만 (위 규칙)
grant select, insert (title, organization, apply_link, description), update (status, admin_comment, reviewed_at), delete on public.reports to authenticated;
grant select, delete on public.chat_rooms to authenticated;
grant select, insert (room_id, content) on public.chat_messages to authenticated;

grant execute on function private.start_chat(text) to authenticated;
grant execute on function public.start_chat(text) to authenticated;
grant execute on function private.delete_my_account() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- 회원가입 함수(supabase/functions/signup)가 이름을 저장하고 가입 수를 셀 때 쓴다
grant select, insert on public.profiles to service_role;
