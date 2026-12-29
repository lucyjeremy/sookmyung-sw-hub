import { supabase, codeClient, unwrap, SERVER_MESSAGE } from '../api/supabase'

const MAIL_MESSAGE = '메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.'

// 로그인 서버의 오류 코드 → 안내 문구
const AUTH_MESSAGES = {
  invalid_credentials: '이메일 또는 비밀번호가 일치하지 않습니다.',
  user_already_exists: '이미 가입된 이메일입니다.',
  email_address_invalid: '이메일 주소를 확인해 주세요.',
  validation_failed: '이메일 주소를 확인해 주세요.',
  otp_expired: '번호가 맞지 않거나 시간이 지났어요. 가장 최근에 온 번호인지 확인해 주세요.',
  over_email_send_rate_limit: '메일을 연달아 요청했어요. 잠시 후 다시 시도해 주세요.',
  over_request_rate_limit: '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.',
  current_password_invalid: '현재 비밀번호가 일치하지 않습니다.',
  same_password: '지금과 다른 비밀번호를 입력해 주세요.',
  weak_password: '더 어려운 비밀번호를 써 주세요.',
}

// 화면에서 오류 종류를 구분할 수 있게 코드도 함께 담음
function toAuthError(error, fallback = SERVER_MESSAGE) {
  console.error(error)
  return Object.assign(new Error(AUTH_MESSAGES[error.code] || fallback), { code: error.code })
}

// 새 비밀번호 확인. 문제가 있으면 안내 문구, 없으면 빈 글자
export function checkNewPassword(password, passwordCheck) {
  if (password.length < 8) return '비밀번호는 8자 이상이어야 합니다.'
  if (password.length > 72) return '비밀번호는 72자까지 쓸 수 있습니다.'
  if (password !== passwordCheck) return '비밀번호가 일치하지 않습니다.'
  return ''
}


// ───────────── 메일로 보내는 확인 번호 ─────────────

// 회원가입 1단계: 확인 번호를 메일로 보냄. 번호를 확인해야 회원이 됨
export async function signup({ name, email, password }) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } })
  if (error) throw toAuthError(error, MAIL_MESSAGE)
  // 이미 가입된 이메일이면 서버 설정에 따라 오류 대신 빈 계정을 돌려주기도 함 (메일은 가지 않음)
  if (!data.user?.identities?.length) throw new Error(AUTH_MESSAGES.user_already_exists)
}

export async function resendSignupCode(email) {
  const { error } = await supabase.auth.resend({ type: 'signup', email })
  if (error) throw toAuthError(error, MAIL_MESSAGE)
}

// 회원가입 2단계: 번호가 맞으면 로그인
export async function confirmSignup({ name, email, password }, code) {
  const user = await checkCode(email, code, 'email')

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error?.code === 'invalid_credentials') {
    // 다른 사람이 이 이메일로 먼저 가입을 시도해 둔 경우.
    // 메일을 받은 사람이 입력한 이름과 비밀번호로 바꾼 뒤 로그인
    await savePassword(password)
    if (name) unwrap(await codeClient.from('profiles').update({ name }).eq('id', user.id))
    await login(email, password)
  } else if (error) {
    throw toAuthError(error)
  }
  await codeClient.auth.signOut({ scope: 'local' })
}

// 비밀번호 찾기 1단계: 확인 번호를 메일로 보냄
// 가입하지 않은 이메일이어도 서버는 성공이라고 답함 (가입 여부를 남이 알아낼 수 없게)
export async function sendResetCode(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email)
  if (error) throw toAuthError(error, MAIL_MESSAGE)
}

// 비밀번호 찾기 2단계: 번호가 맞으면 새 비밀번호를 저장하고 로그인
export async function resetPassword(email, code, password) {
  await checkCode(email, code, 'recovery')
  await savePassword(password)
  await login(email, password)
  await codeClient.auth.signOut({ scope: 'local' })
}

// 번호 확인. 번호는 한 번만 쓸 수 있어서, 이미 확인한 이메일이면 건너뜀
// (번호는 맞았는데 그다음 단계가 실패해서 버튼을 다시 누른 경우)
async function checkCode(email, code, type) {
  const { data: { session } } = await codeClient.auth.getSession()
  if (session?.user.email === email) return session.user

  const { data, error } = await codeClient.auth.verifyOtp({ email, token: code, type })
  if (error) throw toAuthError(error)
  return data.user
}

async function savePassword(password) {
  const { error } = await codeClient.auth.updateUser({ password })
  // 쓰던 비밀번호를 그대로 입력했으면 바꿀 것이 없음
  if (error && error.code !== 'same_password') throw toAuthError(error)
}


// ───────────── 로그인, 내 정보 ─────────────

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

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
    current_password: currentPassword,
  })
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
