import { supabase, unwrap, SERVER_MESSAGE } from '../api/supabase'

// 로그인 서버의 오류 코드 → 안내 문구
const AUTH_MESSAGES = {
  invalid_credentials: '이메일 또는 비밀번호가 일치하지 않습니다.',
  over_request_rate_limit: '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.',
  same_password: '지금과 다른 비밀번호를 입력해 주세요.',
  weak_password: '더 어려운 비밀번호를 써 주세요.',
}

function toAuthError(error) {
  console.error(error)
  return new Error(AUTH_MESSAGES[error.code] || SERVER_MESSAGE)
}

// 회원가입 (계정은 서버 함수 supabase/functions/signup이 만듦)
export async function signup({ name, email, password }) {
  const { error } = await supabase.functions.invoke('signup', {
    body: { name, email, password },
  })
  if (error) {
    // 서버 함수가 보낸 안내 문구가 있으면 그대로 보여 줌 (예: 이미 가입된 이메일입니다.)
    const body = error.context instanceof Response
      ? await error.context.json().catch(() => null)
      : null
    throw new Error(body?.message || SERVER_MESSAGE)
  }
}

// 로그인
export async function login(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw toAuthError(error)
}

// 로그아웃 (지금 쓰는 기기에서만)
export async function logout() {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw toAuthError(error)
}

// 회원 이름
export async function getName(userId) {
  const row = unwrap(
    await supabase.from('profiles').select('name').eq('id', userId).maybeSingle()
  )
  return row?.name ?? null
}

export async function updateName(userId, name) {
  unwrap(await supabase.from('profiles').update({ name }).eq('id', userId))
}

// 비밀번호 변경 (현재 비밀번호가 맞는지 먼저 확인)
export async function changePassword(email, currentPassword, newPassword) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: currentPassword })
  if (error?.code === 'invalid_credentials') {
    throw new Error('현재 비밀번호가 일치하지 않습니다.')
  }
  if (error) throw toAuthError(error)

  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
  if (updateError) throw toAuthError(updateError)
}

// 회원 탈퇴 (서버에서 계정을 지우면 북마크·후기 등 본인 데이터도 함께 지워짐)
export async function deleteAccount() {
  unwrap(await supabase.rpc('delete_my_account'))
  await supabase.auth.signOut({ scope: 'local' })
}

// 관리자인지 확인 (관리자 목록은 서버의 admins 표에 있음)
export async function checkAdmin(userId) {
  const row = unwrap(
    await supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
  )
  return row !== null
}
