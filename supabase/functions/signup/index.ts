// 회원가입
// 계정을 만드는 권한은 서버에만 있어서, 브라우저 대신 이 함수가 입력값을 확인하고 계정을 만든다.
import { withSupabase } from 'npm:@supabase/server@1.10.0'

// 한 시간에 만들 수 있는 계정 수 (자동 가입 막기)
const HOURLY_LIMIT = 30

const fail = (status: number, message: string) => Response.json({ message }, { status })

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, { supabaseAdmin }) => {
    if (req.method !== 'POST') return fail(405, '잘못된 요청입니다.')

    const body = await req.json().catch(() => null)
    const name = String(body?.name ?? '').trim()
    const email = String(body?.email ?? '').trim().toLowerCase()
    const password = String(body?.password ?? '')

    if (!name || name.length > 20) return fail(400, '이름은 1~20자로 입력해 주세요.')
    if (password.length < 8 || password.length > 72) {
      return fail(400, '비밀번호는 8자 이상이어야 합니다.')
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const { count, error: countError } = await supabaseAdmin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', oneHourAgo)
    if (countError) {
      console.error('가입 수 확인 실패', countError)
      return fail(500, '가입을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
    if ((count ?? 0) >= HOURLY_LIMIT) {
      return fail(429, '지금 가입이 많아요. 잠시 후 다시 시도해 주세요.')
    }

    // 확인 메일은 보내지 않는다 (메일 발송 서비스를 연결하지 않음)
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    if (error) {
      if (error.code === 'email_exists') return fail(409, '이미 가입된 이메일입니다.')
      if (error.code === 'validation_failed') return fail(400, '이메일 주소를 확인해 주세요.')
      if (error.code === 'weak_password') return fail(400, '더 어려운 비밀번호를 써 주세요.')
      console.error('계정 만들기 실패', error)
      return fail(500, '가입을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
    }

    // 이름 저장에 실패하면 방금 만든 계정도 지워서, 이름 없는 계정이 남지 않게 한다
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({ id: data.user.id, name })
    if (profileError) {
      console.error('이름 저장 실패', profileError)
      await supabaseAdmin.auth.admin.deleteUser(data.user.id)
      return fail(500, '가입을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
    }

    return Response.json({ ok: true }, { status: 201 })
  }),
}
