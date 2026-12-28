-- 0002_email_check.sql: 이메일을 확인한 사람만 회원이 되게 한다
--
-- 가입하면 Supabase Auth가 확인 번호를 메일로 보내고, 맞는 번호를 입력하면 email_confirmed_at을 채운다.
-- 그때 profiles에 줄을 만든다. 다른 표가 모두 profiles를 가리키므로, 확인하기 전에는
-- 아무것도 저장할 수 없고 채팅 상대로도 찾을 수 없다.

create function private.add_confirmed_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- 이름은 가입 화면에서 입력한 값. 비어 있거나 길면 여기서 막히지 않게 고쳐서 넣는다
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(btrim(left(btrim(new.raw_user_meta_data ->> 'name'), 20)), ''), '회원')
  )
  on conflict (id) do nothing;
  return null;
end;
$$;

create trigger on_email_confirmed
  after insert or update of email_confirmed_at on auth.users
  for each row
  when (new.email_confirmed_at is not null)
  execute function private.add_confirmed_profile();

-- 회원가입 서버 함수를 없앴으므로, 그 함수만 쓰던 권한도 닫는다
revoke select, insert on public.profiles from service_role;
